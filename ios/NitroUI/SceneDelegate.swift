import NitroUIRuntime
import UIKit

final class SceneDelegate: NitroUISceneDelegate {
  private func receive(_ contexts: Set<UIOpenURLContext>) {
    guard let url = contexts.first?.url, url.scheme == "wonderous" else { return }
    UserDefaults.standard.set(url.absoluteString, forKey: "wonderous.pendingLink")
    NotificationCenter.default.post(name: Notification.Name("wonderous.link"), object: nil)
  }

  override func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
    receive(options.urlContexts)
    super.scene(scene, willConnectTo: session, options: options)
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    receive(contexts)
  }
}
