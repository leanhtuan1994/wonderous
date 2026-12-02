internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

final class HybridWonderAccessibility: HybridWonderAccessibilitySpec {
  func prefersReducedMotion() -> Bool { UIAccessibility.isReduceMotionEnabled }

  func setButton(view: any HybridViewSpec, label: String, selected: Bool, activate: (any Callback<(), Void>)?) {
    let host: UIView = view.view
    guard let activate else {
      host.accessibilityElements = nil
      return
    }
    let element = (host.accessibilityElements?.first as? ButtonElement) ?? ButtonElement(accessibilityContainer: host)
    element.name = label
    element.action = activate
    element.accessibilityTraits = selected ? [.button, .selected] : .button
    host.accessibilityElements = [element]
  }

  func setPinch(view: any HybridViewSpec, listener: (any Callback<(Double, Double, Bool), Void>)?) {
    let host: UIView = view.view
    for gesture in host.gestureRecognizers ?? [] where gesture is TimelinePinch {
      host.removeGestureRecognizer(gesture)
    }
    if let listener { host.addGestureRecognizer(TimelinePinch(listener: listener)) }
  }
}

// A UIKit accessibility element supplies the default VoiceOver activation action.
// Its frame follows scrolling and layout changes without another JS commit.
private final class ButtonElement: UIAccessibilityElement {
  var action: (any Callback<(), Void>)?
  var name = ""

  override var accessibilityFrame: CGRect {
    get {
      guard let host = accessibilityContainer as? UIView else { return .zero }
      return UIAccessibility.convertToScreenCoordinates(host.bounds, in: host)
    }
    set {}
  }

  override var accessibilityLabel: String? {
    get {
      if !name.isEmpty { return name }
      guard let host = accessibilityContainer as? UIView else { return nil }
      return text(in: host).joined(separator: ", ")
    }
    set {}
  }

  private func text(in view: UIView) -> [String] {
    guard !view.isHidden, view.alpha > 0 else { return [] }
    if let label = view as? UILabel, let text = label.text, !text.isEmpty { return [text] }
    return view.subviews.flatMap { text(in: $0) }
  }

  override func accessibilityActivate() -> Bool {
    guard let action else { return false }
    action.callAndForget()
    return true
  }
}

private final class TimelinePinch: UIPinchGestureRecognizer, UIGestureRecognizerDelegate {
  let listener: any Callback<(Double, Double, Bool), Void>

  init(listener: any Callback<(Double, Double, Bool), Void>) {
    self.listener = listener
    super.init(target: nil, action: nil)
    delegate = self
    cancelsTouchesInView = false
    addTarget(self, action: #selector(changed))
  }

  @objc private func changed() {
    let finished = state == .ended || state == .cancelled || state == .failed
    listener.callAndForget((Double(scale), Double(location(in: view).y), finished))
  }

  func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer,
                         shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer) -> Bool {
    return true
  }
}
