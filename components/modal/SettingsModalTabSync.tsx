import { useEffect, useState } from 'react'
import { Alert, useColorScheme, View } from 'react-native'
import MaterialIcons from '@react-native-vector-icons/material-icons'
import { MindText } from '../MindText'
import { Image } from 'expo-image'
import { useValue } from '@legendapp/state/react'
import { auth$ } from '@/states/auth'
import { isIos, isWeb, nIf } from '@/lib/utils'
import { openDeleteAccount, signOut } from '@/lib/supabase/auth'
import { prepareIosPurchase } from '@/lib/query'
import { deliverIosTransaction, IOS_SYNC_PRODUCT_ID } from '@/lib/ios-billing'
import { useMe } from '@/lib/hooks/useMe'
import MindBilling from '@/modules/mind-billing'
import { MindLink } from '../link/MindLink'
import { MindMenu } from '../menu/MindMenu'
import { capitalize } from 'es-toolkit'
import { t } from 'i18next'
import { MaterialButton } from '../button/IconButtons'
import { MindButton } from '../button/MindButton'
import { useTwColor } from '@/lib/theme'
import { accountChoice$ } from '@/lib/supabase/sync/session'
import type { AccountChoice } from '@/lib/supabase/sync/account'
import { settingsSyncer } from '@/lib/supabase/sync/settings'
import { userStylesSyncer } from '@/lib/supabase/sync/user-styles'
import { chooseAccountData } from '@/lib/hooks/useAccountChoicePrompt'
import { syncMeta$ } from '@/states/sync-meta'
import { saveFile } from '@/lib/file'
import { settingsBackupFilename } from '@/lib/settings-transfer'

const surfaceCls =
  'overflow-hidden rounded-[24px] bg-white dark:bg-zinc-900'
const sectionLabelCls = 'mb-2 px-1 text-[11px] uppercase tracking-[0.18em] text-zinc-600 dark:text-zinc-500'
const TERMS_OF_USE_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/'
const PRIVACY_POLICY_URL = 'https://inks.page/p/privacy'

type BusyAction = 'buy' | 'restore' | 'manage'

// What a merge took the other device's side of, with what this device had kept to put back.
const mergeBackups = [
  { key: 'settings', syncer: settingsSyncer, label: () => t('sync.backupSettings') },
  { key: 'userStyles', syncer: userStylesSyncer, label: () => t('sync.backupUserStyles') },
] as const

const SettingsBadge: React.FC<{ label: string }> = ({ label }) => {
  return (
    <View className="rounded-full border border-zinc-300 dark:border-zinc-700 bg-zinc-200 dark:bg-zinc-950 px-3 py-1">
      <MindText className="text-xs text-zinc-700 dark:text-zinc-300">{label}</MindText>
    </View>
  )
}

const getErrorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error))

export const SettingsModalTabSync = () => {
  const tw = useTwColor()
  const colorScheme = useColorScheme()
  const isDark = colorScheme !== 'light'
  const iconColor = isDark ? tw('zinc-300') : tw('slate-600')
  const { user, userEmail, plan, accessToken } = useValue(auth$)
  const { me } = useMe()
  const planLabel = plan ? capitalize(plan) : t('sync.freePlan')
  const subscribed = Boolean(me?.plan && me.plan !== 'free')
  const viaAppStore = me?.source === 'app_store'
  const [loadingProduct, setLoadingProduct] = useState(isIos)
  const [productPrice, setProductPrice] = useState<string>()
  const [actionError, setActionError] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [busyAction, setBusyAction] = useState<BusyAction | null>(null)
  const restoreConflict = actionError?.startsWith('This App Store subscription is already linked to')
  const needsAccountChoice = useValue(accountChoice$)
  const switchBackup = useValue(syncMeta$.switchBackup)
  const [choosing, setChoosing] = useState<AccountChoice | null>(null)
  const backupTimes = {
    settings: useValue(syncMeta$.settings.backup.savedAt),
    userStyles: useValue(syncMeta$.userStyles.backup.savedAt),
  }
  const restorableBackups = mergeBackups.filter(({ key }) => backupTimes[key])

  const onAccountChoice = async (choice: AccountChoice) => {
    setChoosing(choice)
    try {
      await chooseAccountData(choice)
    } finally {
      setChoosing(null)
    }
  }

  const onExportSwitchBackup = async () => {
    if (!switchBackup) return
    try {
      // A fresh name each time: native saves refuse a file already in the cache.
      await saveFile(`MindTube_bookmarks_${Date.now()}.csv`, switchBackup.bookmarksCsv)
      await saveFile(settingsBackupFilename(), switchBackup.settingsJson)
    } catch (error) {
      setActionError(getErrorMessage(error))
    }
  }

  useEffect(() => {
    if (!isIos || !user) {
      return
    }

    let active = true
    MindBilling.getProducts([IOS_SYNC_PRODUCT_ID])
      .then((products) => {
        if (active) {
          setProductPrice(products[0]?.displayPrice)
        }
      })
      .catch((error) => {
        if (active) {
          setActionError(getErrorMessage(error))
        }
      })
      .finally(() => {
        if (active) {
          setLoadingProduct(false)
        }
      })
    return () => {
      active = false
    }
  }, [user])

  const iosStatusText = me?.ios?.expiresAt
    ? t('sync.expiresAt', {
        value: new Date(me.ios.expiresAt).toLocaleString(),
        interpolation: { escapeValue: false },
      })
    : null

  const withBusyAction = async (action: BusyAction, run: () => Promise<void>) => {
    setBusyAction(action)
    setActionError(undefined)
    setNotice(undefined)
    try {
      await run()
    } catch (error) {
      const message = getErrorMessage(error)
      if (message.includes('Purchase pending approval')) {
        // Ask to Buy: the approved transaction arrives via Transaction.updates.
        setNotice(t('sync.purchasePending'))
      } else if (!message.includes('Purchase cancelled')) {
        // StoreKit reports a dismissed payment sheet as an error.
        setActionError(message)
      }
    } finally {
      setBusyAction(null)
    }
  }

  // The subscription follows the MindTube account, not the Apple ID, so make
  // the account it binds to explicit before StoreKit takes over.
  const confirmAccountBinding = () =>
    new Promise<boolean>((resolve) => {
      Alert.alert(t('sync.purchaseTitle'), t('sync.purchaseConfirm', { email: userEmail || user?.email }), [
        { text: t('buttons.cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('buttons.confirm'), onPress: () => resolve(true) },
      ])
    })

  const onPurchase = () =>
    withBusyAction('buy', async () => {
      if (!(await confirmAccountBinding())) {
        return
      }
      const { appAccountToken } = await prepareIosPurchase()
      const transaction = await MindBilling.purchase(IOS_SYNC_PRODUCT_ID, appAccountToken)
      await deliverIosTransaction(transaction)
    })

  const onRestore = () =>
    withBusyAction('restore', async () => {
      if (!(await confirmAccountBinding())) {
        return
      }
      await prepareIosPurchase()
      const entitlements = await MindBilling.restore()
      const entitlement = entitlements.find((entry) => entry.productId === IOS_SYNC_PRODUCT_ID)
      if (!entitlement) {
        throw new Error(t('sync.noPurchaseToRestore'))
      }
      await deliverIosTransaction(entitlement)
    })

  const onManageSubscriptions = () =>
    withBusyAction('manage', async () => {
      await MindBilling.manageSubscriptions()
    })

  const onDeleteAccount = async () => {
    setActionError(undefined)
    try {
      await openDeleteAccount(accessToken)
    } catch (error) {
      setActionError(getErrorMessage(error))
    }
  }

  const accountMenuItems = [
    ...(isIos && viaAppStore && subscribed
      ? [
          {
            label: t('sync.manageIos'),
            icon: <MaterialIcons name="credit-card" size={18} color={iconColor} />,
            systemImage: 'creditcard',
            handler: () => void onManageSubscriptions(),
          },
        ]
      : []),
    ...(isIos
      ? [
          {
            label: t('sync.restore'),
            icon: <MaterialIcons name="restore" size={18} color={iconColor} />,
            systemImage: 'arrow.clockwise',
            handler: () => void onRestore(),
          },
        ]
      : []),
    {
      label: t('sync.deleteAccount'),
      icon: <MaterialIcons name="delete-outline" size={18} color={iconColor} />,
      systemImage: 'trash',
      handler: () => void onDeleteAccount(),
    },
    {
      label: t('buttons.signOut'),
      icon: <MaterialIcons name="logout" size={18} color={iconColor} />,
      systemImage: 'rectangle.portrait.and.arrow.right',
      handler: signOut,
    },
  ]

  if (!user) {
    return (
      <View className="gap-6">
        <View>
          <MindText className={sectionLabelCls}>{t('sync.label')}</MindText>
          <View className={surfaceCls}>
            <View className="px-5 py-5">
              <MindText className="text-lg font-semibold">{t('sync.label')}</MindText>
              <MindText className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{t('sync.hint')}</MindText>
              <View className="mt-5 items-start">
                {/* Link renders a Text, so style it directly: a View nested in
                    it gets clipped on iOS. */}
                <MindLink
                  className="overflow-hidden rounded-full bg-indigo-600 px-6 py-2 text-white dark:bg-indigo-500"
                  href="https://mindtube.inks.page/auth/app"
                  target="_blank"
                >
                  Login MindTube
                </MindLink>
              </View>
            </View>
          </View>
        </View>
      </View>
    )
  }

  return (
    <View className="gap-6">
      <View>
        <MindText className={sectionLabelCls}>{t('sync.label')}</MindText>
        <View className={surfaceCls}>
          <View className="flex-row items-center gap-3 px-4 py-4">
            <Image
              style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: tw('zinc-900') }}
              source={user.picture}
              contentFit="cover"
            />
            <View className="flex-1">
              <MindText className="font-medium">{userEmail || user.email}</MindText>
              <MindText className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {t('sync.currentPlan')}: {planLabel}
              </MindText>
            </View>
            <MindMenu
              trigger={isWeb ? <MaterialButton name="more-vert" /> : isIos ? 'ellipsis' : 'filled.MoreVert'}
              items={accountMenuItems}
            />
          </View>
        </View>
      </View>

      {nIf(
        needsAccountChoice,
        <View>
          <MindText className={sectionLabelCls}>{t('sync.accountChoiceTitle')}</MindText>
          <View className={surfaceCls}>
            <View className="px-5 py-5">
              <MindText className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {t('sync.accountChoiceMessage')}
              </MindText>
              <MindText className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {t('sync.accountChoiceHint')}
              </MindText>
              <View className="mt-5 gap-3">
                <MindButton
                  loading={choosing === 'useAccount'}
                  disabled={Boolean(choosing)}
                  onPress={() => void onAccountChoice('useAccount')}
                >
                  {t('sync.accountChoiceUseAccount')}
                </MindButton>
                <MindButton
                  variant="outline"
                  loading={choosing === 'mergeDevice'}
                  disabled={Boolean(choosing)}
                  onPress={() => void onAccountChoice('mergeDevice')}
                >
                  {t('sync.accountChoiceMerge')}
                </MindButton>
              </View>
            </View>
          </View>
        </View>,
      )}

      <View>
        <MindText className={sectionLabelCls}>{t('sync.currentPlan')}</MindText>
        <View className={surfaceCls}>
          <View className="px-5 py-5">
            <View className="flex-row flex-wrap gap-2">
              <SettingsBadge label={planLabel} />
              {nIf(viaAppStore, <SettingsBadge label={t('sync.activeViaIos')} />)}
            </View>
            <MindText className="mt-4 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{t('sync.hint')}</MindText>
            {nIf(
              iosStatusText,
              <MindText className="mt-3 text-xs text-zinc-600 dark:text-zinc-500">{iosStatusText}</MindText>,
            )}
            {nIf(notice, <MindText className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">{notice}</MindText>)}
            {nIf(actionError, <MindText className="mt-3 text-sm text-red-500">{actionError}</MindText>)}
            {nIf(
              switchBackup && !needsAccountChoice,
              <View className="mt-3 gap-2">
                <MindButton variant="outline" onPress={() => void onExportSwitchBackup()}>
                  {t('sync.exportSwitchBackup')}
                </MindButton>
                <MindText className="text-xs text-zinc-600 dark:text-zinc-500">
                  {t('sync.exportSwitchBackupHint', {
                    date: new Date(switchBackup?.savedAt ?? 0).toLocaleString(),
                    interpolation: { escapeValue: false },
                  })}
                </MindText>
              </View>,
            )}
            {nIf(
              restorableBackups.length > 0,
              <View className="mt-4 gap-2">
                <MindText className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">{t('sync.mergeBackupHint')}</MindText>
                {restorableBackups.map(({ key, syncer, label }) => (
                  <MindButton key={key} variant="outline" onPress={() => syncer.restoreBackup()}>
                    {t('sync.restoreMergeBackup', {
                      name: label(),
                      date: new Date(backupTimes[key]!).toLocaleString(),
                      interpolation: { escapeValue: false },
                    })}
                  </MindButton>
                ))}
              </View>,
            )}
            {nIf(
              restoreConflict,
              <View className="mt-3">
                <MindButton variant="outline" onPress={signOut}>
                  {t('sync.signOutSwitch')}
                </MindButton>
              </View>,
            )}
            {isIos ? (
              // App Review does not allow pointing iOS users at the web checkout.
              <View className="mt-5 gap-3">
                {nIf(
                  !subscribed,
                  <>
                    {nIf(
                      loadingProduct,
                      <MindText className="text-sm text-zinc-600 dark:text-zinc-400">{t('sync.priceLoading')}</MindText>,
                    )}
                    {nIf(
                      !loadingProduct && !productPrice,
                      <MindText className="text-sm text-zinc-600 dark:text-zinc-400">
                        {t('sync.productUnavailable')}
                      </MindText>,
                    )}
                    <MindButton
                      loading={busyAction === 'buy'}
                      disabled={loadingProduct || !productPrice || busyAction !== null}
                      onPress={() => void onPurchase()}
                    >
                      {productPrice ? `${t('sync.buy')} ${productPrice}` : t('sync.buy')}
                    </MindButton>
                  </>,
                )}
                {nIf(
                  busyAction === 'restore' || busyAction === 'manage',
                  <MindText className="text-sm text-zinc-600 dark:text-zinc-400">
                    {busyAction === 'manage' ? t('sync.manageIos') : t('sync.restore')}
                  </MindText>,
                )}
                <View className="gap-2 rounded-2xl border border-zinc-300 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-950/70 px-4 py-3">
                  <MindText className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                    {t('sync.legalNotice')}
                  </MindText>
                  <View className="flex-row flex-wrap gap-3">
                    <MindLink href={TERMS_OF_USE_URL}>
                      <MindText className="text-xs text-zinc-900 dark:text-zinc-100 underline">
                        {t('sync.termsOfUse')}
                      </MindText>
                    </MindLink>
                    <MindLink href={PRIVACY_POLICY_URL}>
                      <MindText className="text-xs text-zinc-900 dark:text-zinc-100 underline">
                        {t('sync.privacyPolicy')}
                      </MindText>
                    </MindLink>
                  </View>
                </View>
              </View>
            ) : (
              <View className="mt-5">
                {viaAppStore ? (
                  <MindText className="text-sm text-zinc-600 dark:text-zinc-400">{t('sync.activeViaIos')}</MindText>
                ) : (
                  <MindLink href="https://mindtube.inks.page/app">
                    <View className="items-center rounded-full border border-zinc-300 bg-zinc-100 px-5 py-2.5 dark:border-zinc-700 dark:bg-zinc-950">
                      <MindText className="text-sm text-zinc-900 dark:text-zinc-100">{t('sync.managePlan')}</MindText>
                    </View>
                  </MindLink>
                )}
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  )
}
