internal import Foundation
internal import UIKit

@MainActor
final class PhotoViewer: UIViewController, UIScrollViewDelegate {
  private let urls: [URL]
  private var index: Int
  private let onClose: ((Int) -> Void)?
  private let previous = UIButton(type: .system)
  private let nextButton = UIButton(type: .system)
  private let scroll = UIScrollView()
  private let photo = UIImageView()
  private var download: Task<Void, Never>?

  init(urls: [URL], index: Int, onClose: ((Int) -> Void)? = nil) {
    self.urls = urls
    self.index = index
    self.onClose = onClose
    super.init(nibName: nil, bundle: nil)
    modalPresentationStyle = .fullScreen
    modalTransitionStyle = .crossDissolve
  }
  required init?(coder: NSCoder) { return nil }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .black
    scroll.delegate = self
    scroll.minimumZoomScale = 1
    scroll.maximumZoomScale = 5
    scroll.contentInsetAdjustmentBehavior = .never
    photo.contentMode = .scaleAspectFit
    view.addSubview(scroll)
    scroll.addSubview(photo)
    let unzoom = UITapGestureRecognizer(target: self, action: #selector(resetZoom))
    unzoom.numberOfTapsRequired = 2
    scroll.addGestureRecognizer(unzoom)
    let close = UIButton(type: .close)
    close.addAction(UIAction { [weak self] _ in self?.dismiss(animated: true) }, for: .touchUpInside)
    close.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(close)
    NSLayoutConstraint.activate([
      close.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 16),
      close.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 8),
      close.widthAnchor.constraint(equalToConstant: 44), close.heightAnchor.constraint(equalToConstant: 44)
    ])
    if urls.count > 1 {
      let row = UIStackView(arrangedSubviews: [previous, nextButton])
      row.axis = .horizontal
      row.spacing = 8
      for (button, delta) in [(previous, -1), (nextButton, 1)] {
        button.accessibilityLabel = NSLocalizedString(delta < 0 ? "Previous" : "Next", comment: "")
        button.setImage(UIImage(systemName: delta < 0 ? "arrow.left" : "arrow.right"), for: .normal)
        button.tintColor = .white
        button.backgroundColor = UIColor(white: 0.16, alpha: 0.85)
        button.layer.cornerRadius = 24
        button.widthAnchor.constraint(equalToConstant: 48).isActive = true
        button.heightAnchor.constraint(equalToConstant: 48).isActive = true
        button.addAction(UIAction { [weak self] _ in self?.move(delta) }, for: .touchUpInside)
        let swipe = UISwipeGestureRecognizer(target: self, action: #selector(swiped(_:)))
        swipe.direction = delta < 0 ? .right : .left
        swipe.delegate = self
        scroll.addGestureRecognizer(swipe)
      }
      row.translatesAutoresizingMaskIntoConstraints = false
      view.addSubview(row)
      NSLayoutConstraint.activate([
        row.centerXAnchor.constraint(equalTo: view.centerXAnchor),
        row.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -24)
      ])
    }
    load()
  }

  @objc private func swiped(_ gesture: UISwipeGestureRecognizer) {
    move(gesture.direction == .left ? 1 : -1)
  }

  private func move(_ delta: Int) {
    guard urls.indices.contains(index + delta) else { return }
    let distance = CGFloat(delta) * view.bounds.width
    let outgoing = UIAccessibility.isReduceMotionEnabled ? nil : scroll.snapshotView(afterScreenUpdates: false)
    if let outgoing {
      outgoing.frame = view.bounds
      outgoing.isUserInteractionEnabled = false
      view.insertSubview(outgoing, aboveSubview: scroll)
    }
    index += delta
    scroll.zoomScale = 1
    photo.image = nil
    load()
    if let outgoing {
      scroll.transform = CGAffineTransform(translationX: distance, y: 0)
      UIView.animate(withDuration: 0.3, delay: 0, options: [.curveEaseOut, .allowUserInteraction], animations: {
        outgoing.transform = CGAffineTransform(translationX: -distance, y: 0)
        self.scroll.transform = .identity
      }, completion: { _ in outgoing.removeFromSuperview() })
    }
  }

  private func load() {
    previous.isEnabled = index > 0
    nextButton.isEnabled = index < urls.count - 1
    let imageURL = urls[index]
    download?.cancel()
    download = Task {
      do {
        let (bytes,response) = try await URLSession.shared.data(from: imageURL)
        guard (response as? HTTPURLResponse)?.statusCode == 200, let image = UIImage(data: bytes) else {
          throw URLError(.cannotDecodeContentData)
        }
        if !Task.isCancelled { photo.image = image }
      } catch {
        guard !Task.isCancelled else { return }
        let alert = UIAlertController(title: NSLocalizedString("Unable to load photo", comment: ""), message: error.localizedDescription, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: NSLocalizedString("Retry", comment: ""), style: .default) { [weak self] _ in self?.load() })
        alert.addAction(UIAlertAction(title: NSLocalizedString("Close", comment: ""), style: .cancel) { [weak self] _ in self?.presentingViewController?.dismiss(animated: true) })
        present(alert, animated: true)
      }
    }
  }

  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    if scroll.frame.size != view.bounds.size {
      scroll.zoomScale = 1
      scroll.frame = view.bounds
      photo.frame = scroll.bounds
      scroll.contentSize = photo.bounds.size
    }
  }
  override func viewDidDisappear(_ animated: Bool) {
    super.viewDidDisappear(animated)
    if isBeingDismissed { download?.cancel(); onClose?(index) }
  }
  @objc private func resetZoom() { scroll.setZoomScale(1, animated: true) }
  func viewForZooming(in scrollView: UIScrollView) -> UIView? { photo }
}

extension PhotoViewer: UIGestureRecognizerDelegate {
  func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool { scroll.zoomScale <= 1 }
}
