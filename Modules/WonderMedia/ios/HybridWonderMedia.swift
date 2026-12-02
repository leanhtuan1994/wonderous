internal import Foundation
internal import WebKit
internal import NitroModules
internal import UIKit
internal import WidgetKit

final class HybridWonderMedia: HybridWonderMediaSpec {
  private var observer: NSObjectProtocol?
  var onLink: (any Callback<String, Void>)? {
    didSet {
      if let observer { NotificationCenter.default.removeObserver(observer) }
      observer = nil
      if onLink != nil {
        observer = NotificationCenter.default.addObserver(forName: Notification.Name("wonderous.link"), object: nil, queue: .main) { [weak self] _ in
          guard let self, let callback = self.onLink else { return }
          let link = self.takePendingLink()
          if !link.isEmpty { callback.callAndForget(link) }
        }
      }
    }
  }
  deinit { if let observer { NotificationCenter.default.removeObserver(observer) } }

  func takePendingLink() -> String {
    let key = "wonderous.pendingLink"
    let url = UserDefaults.standard.string(forKey: key) ?? ""
    UserDefaults.standard.removeObject(forKey: key)
    return url
  }

  func showPhoto(url: String) throws {
    guard let imageURL = URL(string: url), imageURL.scheme == "https" else { return }
    Task { @MainActor in present(PhotoViewer(urls: [imageURL], index: 0)) }
  }

  func showGallery(urls: [String], index: Double, onClose: any Callback<Double, Void>) throws {
    let addresses = urls.compactMap { URL(string: $0) }.filter { $0.scheme == "https" }
    guard addresses.count == urls.count, addresses.indices.contains(Int(index)) else { return }
    Task { @MainActor in
      present(PhotoViewer(urls: addresses, index: Int(index)) { page in
        onClose.callAndForget(Double(page))
      })
    }
  }

  func preferredLanguage() throws -> String { Locale.preferredLanguages.first ?? "en" }

  @MainActor private func present(_ screen: UIViewController) {
    let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
      .first { $0.activationState == .foregroundActive }
    var presenter = scene?.keyWindow?.rootViewController
    while let next = presenter?.presentedViewController { presenter = next }
    presenter?.present(screen, animated: true)
  }

  func showMap(latitude: Double, longitude: Double, title: String) throws {
    guard (-90...90).contains(latitude), (-180...180).contains(longitude) else { return }
    var map = URLComponents(string: "https://maps.google.com/maps")!
    map.queryItems = [
      URLQueryItem(name: "q", value: "\(latitude),\(longitude)"), URLQueryItem(name: "t", value: "h"),
      URLQueryItem(name: "z", value: "17"), URLQueryItem(name: "output", value: "embed")
    ]
    guard let url = map.url else { return }
    Task { @MainActor in showWeb(url, title: title, isVideo: false) }
  }

  func showVideo(id: String) throws {
    guard id.range(of: "^[A-Za-z0-9_-]{11}$", options: .regularExpression) != nil,
          let url = URL(string: "https://www.youtube-nocookie.com/embed/" + id + "?playsinline=1") else { return }
    Task { @MainActor in showWeb(url, title: "YouTube", isVideo: true) }
  }

  @MainActor private func showWeb(_ url: URL, title: String, isVideo: Bool) {
    let config = WKWebViewConfiguration()
    config.allowsInlineMediaPlayback = true
    let web = WKWebView(frame: .zero, configuration: config)
    let screen = UIViewController()
    screen.view = web
    screen.title = title
    screen.navigationItem.leftBarButtonItem = UIBarButtonItem(systemItem: .close, primaryAction: UIAction { [weak screen] _ in screen?.dismiss(animated: true) })
    let origin = URL(string: "https://" + (Bundle.main.bundleIdentifier ?? "com.leanhtuan.wonderous") + "/")!
    if isVideo {
      var request = URLRequest(url: url)
      request.setValue(origin.absoluteString, forHTTPHeaderField: "Referer")
      web.load(request)
    } else {
      let address = url.absoluteString.replacingOccurrences(of: "&", with: "&amp;")
      web.loadHTMLString("""
        <!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
        <style>html,body,iframe{width:100%;height:100%;margin:0;border:0;display:block}</style>
        <iframe src="\(address)" allowfullscreen></iframe>
        """, baseURL: origin)
    }
    let navigation = UINavigationController(rootViewController: screen)
    navigation.view.accessibilityIdentifier = isVideo ? "wonderousVideo" : "wonderousMap"
    navigation.modalPresentationStyle = .fullScreen
    present(navigation)
  }

  func updateCollection(count: Double, id: String, title: String, date: String) throws {
    let defaults = UserDefaults(suiteName: "group.com.leanhtuan.wonderous.widget")
    defaults?.set(Int(count), forKey: "discoveredCount")
    defaults?.set(title, forKey: "lastDiscoveredTitle")
    defaults?.set(date, forKey: "lastDiscoveredSubTitle")
    defaults?.set(id, forKey: "lastDiscoveredID")
    defaults?.removeObject(forKey: "lastDiscoveredImageData")
    WidgetCenter.shared.reloadTimelines(ofKind: "WonderousWidget")
    guard !id.isEmpty, id.allSatisfy({ $0.isNumber }),
          let url = URL(string: "https://www.wonderous.info/met/" + id + "_600.jpg") else { return }
    if date.isEmpty, let details = URL(string: "https://www.wonderous.info/met/" + id + ".json") {
      URLSession.shared.dataTask(with: details) { data, _, _ in
        guard let data, let record = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let date = record["objectDate"] as? String, defaults?.string(forKey: "lastDiscoveredID") == id else { return }
        defaults?.set(date, forKey: "lastDiscoveredSubTitle")
        WidgetCenter.shared.reloadTimelines(ofKind: "WonderousWidget")
      }.resume()
    }
    URLSession.shared.dataTask(with: url) { data, response, _ in
      guard let data, (response as? HTTPURLResponse)?.statusCode == 200, UIImage(data: data) != nil,
            defaults?.string(forKey: "lastDiscoveredID") == id else { return }
      defaults?.set(data.base64EncodedString(), forKey: "lastDiscoveredImageData")
      WidgetCenter.shared.reloadTimelines(ofKind: "WonderousWidget")
    }.resume()
  }
}
