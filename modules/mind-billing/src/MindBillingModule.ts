import { NativeModule, requireNativeModule } from 'expo'
import { isIos } from '@/lib/utils'

export interface MindBillingProduct {
  id: string
  title: string
  description: string
  displayPrice: string
}

export interface MindBillingEntitlement {
  transactionId: string
  originalTransactionId: string
  productId: string
  purchaseDate: string
  expirationDate: string | null
  revocationDate: string | null
  appAccountToken: string | null
  environment: string | null
  signedTransactionInfo: string
}

type MindBillingEvents = {
  onTransactionUpdated: (transaction: MindBillingEntitlement) => void
}

declare class MindBillingModule extends NativeModule<MindBillingEvents> {
  getProducts(productIds: string[]): Promise<MindBillingProduct[]>
  /* Resolves with an unfinished transaction; call finishTransaction once the backend has it. */
  purchase(productId: string, appAccountToken: string): Promise<MindBillingEntitlement>
  restore(): Promise<MindBillingEntitlement[]>
  getUnfinishedTransactions(): Promise<MindBillingEntitlement[]>
  finishTransaction(transactionId: string): Promise<void>
  manageSubscriptions(): Promise<void>
}

const unsupportedError = () => Promise.reject(new Error('In-app purchases are only available on iOS'))

const MindBilling = isIos
  ? requireNativeModule<MindBillingModule>('MindBilling')
  : ({
      getProducts: unsupportedError,
      purchase: unsupportedError,
      restore: unsupportedError,
      getUnfinishedTransactions: unsupportedError,
      finishTransaction: unsupportedError,
      manageSubscriptions: unsupportedError,
      addListener: () => ({ remove: () => {} }),
    } as unknown as MindBillingModule)

export default MindBilling
