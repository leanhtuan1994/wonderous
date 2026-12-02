import NitroUIApp
import NitroUIDev
import NitroUIRuntime
import UIKit

@main
final class AppDelegate: NitroUIAppDelegate {
  func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask {
    guard let window, window.traitCollection.userInterfaceIdiom == .phone else { return .all }
    var top = window.rootViewController
    while let presented = top?.presentedViewController { top = presented }
    return top?.viewIfLoaded?.accessibilityIdentifier == "wonderousVideo" ? .allButUpsideDown : .portrait
  }

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    nitroUIRegisterAppModules()
    #if DEBUG
    if !ProcessInfo.processInfo.arguments.contains("-WonderousBundledDebug") {
      registerDevLoader()
    }
    #endif
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}
