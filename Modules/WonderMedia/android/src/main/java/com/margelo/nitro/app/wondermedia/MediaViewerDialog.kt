package com.margelo.nitro.app.wondermedia

import android.annotation.SuppressLint
import android.app.Dialog
import android.content.ActivityNotFoundException
import android.content.DialogInterface
import android.content.Intent
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.text.TextUtils
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Button
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.TextView
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.FragmentActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import kotlin.math.roundToInt

/** Keeps media over the current Nitro screen, including while a native map or video is loading. */
class MediaViewerDialog : DialogFragment() {
  private var webView: WebView? = null
  private var photoIndex = 0
  internal var onGalleryClosed: ((Int) -> Unit)? = null

  override fun onCreateDialog(savedInstanceState: Bundle?) =
    Dialog(requireContext(), android.R.style.Theme_Material_NoActionBar)

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, savedInstanceState: Bundle?): View {
    val context = requireContext()
    val args = requireArguments()
    val photos = args.getStringArray("photos")
    val videoId = args.getString("videoId")
    val layout = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      setBackgroundColor(Color.BLACK)
    }
    ViewCompat.setOnApplyWindowInsetsListener(layout) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      insets
    }
    val toolbar = LinearLayout(context).apply { gravity = Gravity.CENTER_VERTICAL }
    val buttonSize = (48 * resources.displayMetrics.density).roundToInt()
    toolbar.addView(ImageButton(context).apply {
      setImageResource(android.R.drawable.ic_menu_close_clear_cancel)
      setColorFilter(Color.WHITE)
      setBackgroundColor(Color.TRANSPARENT)
      contentDescription = getString(android.R.string.cancel)
      setOnClickListener { dismiss() }
    }, buttonSize, buttonSize)
    toolbar.addView(TextView(context).apply {
      text = args.getString("title")
      textSize = 18f
      setTextColor(Color.WHITE)
    }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
    if (videoId != null) {
      val external = Uri.parse("https://www.youtube.com/watch?v=$videoId")
      toolbar.addView(Button(context).apply {
        text = "YouTube ↗"
        isAllCaps = false
        setTextColor(Color.WHITE)
        setBackgroundColor(Color.TRANSPARENT)
        setOnClickListener { openExternal(external) }
      })
    }
    if (photos != null) {
      photoIndex = savedInstanceState?.getInt("photoIndex") ?: args.getInt("photoIndex")
      val gallery = photoGallery(photos, toolbar)
      layout.addView(gallery, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
      return layout
    }
    val source = Uri.parse(requireNotNull(args.getString("url")))
    layout.addView(toolbar)
    val web = WebView(context).apply {
      setBackgroundColor(Color.BLACK)
      settings.javaScriptEnabled = true
      settings.domStorageEnabled = true
      settings.allowFileAccess = false
      settings.allowContentAccess = false
      webViewClient = object : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
          if (!request.isForMainFrame || request.url.host == source.host && request.url.scheme == "https") return false
          if (request.hasGesture() && request.url.scheme == "https") openExternal(request.url)
          return true
        }
      }
    }
    layout.addView(web, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
    webView = web
    if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
      if (videoId != null) {
        // Embedded YouTube players identify Android apps by this HTTPS package-name origin.
        web.loadUrl(source.toString(), mapOf("Referer" to "https://${context.packageName}/"))
      } else {
        val url = TextUtils.htmlEncode(source.toString())
        val page = """<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
          <style>html,body,iframe{width:100%;height:100%;border:0;margin:0;display:block}</style>
          <iframe src="$url" allowfullscreen></iframe>"""
        web.loadDataWithBaseURL("https://${context.packageName}/", page, "text/html", "UTF-8", null)
      }
    }
    return layout
  }

  private fun photoGallery(urls: Array<String>, toolbar: View): View {
    val context = requireContext()
    val gallery = FrameLayout(context)
    val photoContainer = FrameLayout(context)
    gallery.addView(photoContainer)
    gallery.addView(toolbar, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP))
    val arrows = LinearLayout(context).apply { gravity = Gravity.CENTER }
    val chinese = resources.configuration.locales[0].language == "zh"
    fun arrow(symbol: String, label: String) = Button(context).apply {
      text = symbol
      textSize = 24f
      contentDescription = label
      setTextColor(Color.WHITE)
      setBackgroundColor(0xb31e1b18.toInt())
      arrows.addView(this)
    }
    val previous = arrow("‹", if (chinese) "上一张" else "Previous photo")
    val next = arrow("›", if (chinese) "下一张" else "Next photo")
    if (urls.size > 1) gallery.addView(arrows, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL))
    fun display(index: Int) {
      if (index !in urls.indices) return
      val direction = index.compareTo(photoIndex)
      photoIndex = index
      previous.isEnabled = index > 0
      next.isEnabled = index < urls.lastIndex
      previous.alpha = if (previous.isEnabled) 1f else .35f
      next.alpha = if (next.isEnabled) 1f else .35f
      val outgoing = photoContainer.getChildAt(photoContainer.childCount - 1)
      // A second tap can arrive before the previous outgoing page finishes.
      while (photoContainer.childCount > 1) photoContainer.removeViewAt(0)
      val photo = ZoomPhotoView(context)
      photo.onPage = { direction -> display(photoIndex + direction) }
      photoContainer.addView(photo)
      photo.load(Uri.parse(urls[index]))
      if (outgoing != null && direction != 0) {
        val distance = direction * photoContainer.width.toFloat()
        photo.translationX = distance
        val curve = android.view.animation.DecelerateInterpolator()
        photo.animate().translationX(0f).setDuration(300).setInterpolator(curve).start()
        outgoing.animate().translationX(-distance).setDuration(300).setInterpolator(curve)
          .withEndAction { photoContainer.removeView(outgoing) }.start()
      } else if (outgoing != null) {
        photoContainer.removeView(outgoing)
      }
    }
    previous.setOnClickListener { display(photoIndex - 1) }
    next.setOnClickListener { display(photoIndex + 1) }
    display(photoIndex)
    return gallery
  }

  override fun onDismiss(dialog: DialogInterface) {
    super.onDismiss(dialog)
    if (arguments?.getString("videoId") != null) activity?.let { updateOrientation(it, videoVisible = false) }
    onGalleryClosed?.invoke(photoIndex)
    onGalleryClosed = null
  }

  override fun onStart() {
    super.onStart()
    if (arguments?.getString("videoId") != null) updateOrientation(requireActivity(), videoVisible = true)
    dialog?.window?.let { window ->
      WindowCompat.setDecorFitsSystemWindows(window, false)
      window.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    }
  }

  private fun openExternal(uri: Uri) {
    try {
      startActivity(Intent(Intent.ACTION_VIEW, uri))
    } catch (_: ActivityNotFoundException) {
      // Devices without a browser can still use the current map or video player.
    }
  }

  override fun onSaveInstanceState(outState: Bundle) {
    super.onSaveInstanceState(outState)
    outState.putInt("photoIndex", photoIndex)
    webView?.saveState(outState)
  }

  override fun onResume() {
    super.onResume()
    webView?.onResume()
  }

  override fun onPause() {
    webView?.onPause()
    super.onPause()
  }

  override fun onDestroyView() {
    webView?.let { web ->
      (web.parent as? ViewGroup)?.removeView(web)
      web.destroy()
    }
    webView = null
    super.onDestroyView()
  }

  companion object {
    const val TAG = "WonderMedia"

    fun updateOrientation(activity: FragmentActivity, videoVisible: Boolean =
      activity.supportFragmentManager.findFragmentByTag(TAG)?.arguments?.getString("videoId") != null) {
      val smallScreen = activity.resources.configuration.smallestScreenWidthDp < 600
      val orientation = if (smallScreen && !videoVisible) ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
        else ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR
      if (activity.requestedOrientation != orientation) activity.requestedOrientation = orientation
    }
  }
}
