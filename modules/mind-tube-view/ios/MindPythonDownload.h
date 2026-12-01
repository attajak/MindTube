#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

typedef void (^MindDownloadProgressHandler)(double progress, NSString *line);

@interface MindPythonDownload : NSObject
+ (nullable NSString *)downloadURL:(NSString *)url
                         directory:(NSString *)directory
                             proxy:(nullable NSString *)proxy
                          progress:(nullable MindDownloadProgressHandler)progress
                             error:(NSError **)error NS_SWIFT_NAME(download(url:directory:proxy:progress:));
@end

NS_ASSUME_NONNULL_END
