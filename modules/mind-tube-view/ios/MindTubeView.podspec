Pod::Spec.new do |s|
  s.name           = 'MindTubeView'
  s.version        = '1.0.0'
  s.summary        = 'The MindTube web view and its native surface.'
  s.description    = 'The MindTube web view and its native surface.'
  s.author         = 'Nonbili'
  s.homepage       = 'https://github.com/rnons/mindtube'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '*.{h,m,mm,swift,hpp,cpp}'
  vendor_framework = File.join(__dir__, 'vendor/Python.xcframework')
  unless File.directory?(vendor_framework)
    prepare_script = File.expand_path('../../../scripts/prepare-ios-ytdlp.sh', __dir__)
    system('bash', prepare_script) || raise('Failed to prepare iOS yt-dlp runtime')
  end
  s.vendored_frameworks = 'vendor/Python.xcframework'
end
