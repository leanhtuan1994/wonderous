package com.margelo.nitro.app.wondermedia

import android.net.Uri
import android.os.Bundle
import android.os.LocaleList
import android.view.ViewGroup
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView
import java.lang.ref.WeakReference
import java.util.WeakHashMap

class HybridWonderMedia : HybridWonderMediaSpec() {
  override var onLink: Callback<(String) -> Unit>? = null
  private val previews = WeakHashMap<ViewGroup, WeakReference<InlineMapPreview>>()

  override fun preferredLanguage(): String = LocaleList.getDefault()[0].toLanguageTag()

  // Only the iOS widget delivers collection links in the original app.
  override fun takePendingLink(): String = ""

  private fun mapUrl(latitude: Double, longitude: Double, mapType: String, zoom: String, language: String): Uri =
    Uri.parse("https://maps.google.com/maps").buildUpon()
      .appendQueryParameter("q", "$latitude,$longitude")
      .appendQueryParameter("t", mapType)
      .appendQueryParameter("z", zoom)
      .appendQueryParameter("hl", language)
      .appendQueryParameter("output", "embed")
      .build()

  override fun setMapPreview(view: HybridViewSpec, latitude: Double, longitude: Double, language: String, enabled: Boolean) {
    val host = (view as NativeView).nativeState.view as? ViewGroup ?: return
    val current = previews[host]?.get()
    val url = if (enabled && latitude in -90.0..90.0 && longitude in -180.0..180.0)
      mapUrl(latitude, longitude, "m", "3", language) else null
    if (current?.url == url) return
    current?.dispose()
    previews.remove(host)
    if (url != null) previews[host] = WeakReference(InlineMapPreview(host, url))
  }

  override fun showMap(latitude: Double, longitude: Double, title: String) {
    if (latitude !in -90.0..90.0 || longitude !in -180.0..180.0) return
    openViewer(mapUrl(latitude, longitude, "h", "17", preferredLanguage()), title)
  }

  override fun showVideo(id: String) {
    if (!VIDEO_ID.matches(id)) return
    openViewer(Uri.parse("https://www.youtube-nocookie.com/embed/$id?playsinline=1"), "YouTube", id)
  }

  override fun showPhoto(url: String) {
    openPhotos(arrayOf(url), 0, null)
  }

  override fun showGallery(urls: Array<String>, index: Double, onClose: Callback<(Double) -> Unit>) {
    openPhotos(urls, index.toInt()) { position -> onClose.callAndForget(position.toDouble()) }
  }

  private fun openPhotos(urls: Array<String>, index: Int, closed: ((Int) -> Unit)?) {
    if (urls.isEmpty() || urls.any { Uri.parse(it).let { uri -> uri.scheme != "https" || uri.host.isNullOrEmpty() } }) return
    present(Bundle().apply {
      putStringArray("photos", urls)
      putInt("photoIndex", index.coerceIn(urls.indices))
    }, closed)
  }

  private fun openViewer(uri: Uri, title: String, videoId: String? = null) {
    present(Bundle().apply {
      putString("url", uri.toString())
      putString("title", title)
      putString("videoId", videoId)
    })
  }

  private fun present(options: Bundle, closed: ((Int) -> Unit)? = null) {
    val activity = AndroidHost.activity
    activity.runOnUiThread {
      val manager = activity.supportFragmentManager
      if (manager.isStateSaved || manager.findFragmentByTag(MediaViewerDialog.TAG) != null) return@runOnUiThread
      MediaViewerDialog().apply {
        arguments = options
        onGalleryClosed = closed
      }.show(manager, MediaViewerDialog.TAG)
    }
  }

  override fun updateCollection(count: Double, id: String, title: String, date: String) {
    // The original Wonderous collection widget is available on iOS.
  }

  companion object : HybridWonderMediaSpec.Companion {
    private val VIDEO_ID = Regex("[A-Za-z0-9_-]{11}")
    override fun constructor() = HybridWonderMedia()
  }
}
