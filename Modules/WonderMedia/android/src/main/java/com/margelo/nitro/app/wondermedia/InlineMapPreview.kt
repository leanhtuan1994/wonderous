package com.margelo.nitro.app.wondermedia

import android.annotation.SuppressLint
import android.graphics.Color
import android.net.Uri
import android.text.TextUtils
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import com.margelo.nitro.renderer.Frame
import com.margelo.nitro.renderer.ViewState

/** Draws over the bundled map while all touch and accessibility events stay with the Nitro button. */
internal class InlineMapPreview(private val host: ViewGroup, val url: Uri) : View.OnAttachStateChangeListener {
  private var webView: WebView? = null
  private val onLayout = View.OnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> sizeToHost() }

  init {
    host.addOnAttachStateChangeListener(this)
    host.addOnLayoutChangeListener(onLayout)
    if (host.isAttachedToWindow) attach()
  }

  @SuppressLint("SetJavaScriptEnabled")
  private fun attach() {
    val web = object : WebView(host.context) {
      override fun dispatchTouchEvent(event: MotionEvent) = false
    }
    webView = web
    web.tag = ViewState(web)
    web.alpha = 0f
    web.isFocusable = false
    web.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    web.setBackgroundColor(Color.TRANSPARENT)
    web.settings.apply {
      javaScriptEnabled = true
      allowFileAccess = false
      allowContentAccess = false
      mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
    }
    web.webViewClient = object : WebViewClient() {
      private var failed = false

      override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
        request.isForMainFrame || request.url.scheme != "https"

      private fun handleError(request: WebResourceRequest) {
        val frame = request.url
        if (request.isForMainFrame || frame.host == url.host && frame.path == url.path ||
          frame.host == "www.google.com" && frame.path == "/maps/embed") {
          failed = true
          web.alpha = 0f
        }
      }

      override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) = handleError(request)
      override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) = handleError(request)

      override fun onPageFinished(view: WebView, address: String) {
        if (!failed && webView === view) view.alpha = 1f
      }
    }
    // The non-interactive Nitro host measures its native children from their ViewState frames.
    host.addView(web, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    sizeToHost()
    val source = TextUtils.htmlEncode(url.toString())
    val page = """<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
      <style>body,iframe{margin:0;border:0}iframe{display:block;width:100%;pointer-events:none}</style>
      <iframe src="$source" tabindex="-1"></iframe>
      <script>function fit(){document.querySelector('iframe').style.height=innerHeight+'px'}
      addEventListener('resize',fit);fit()</script>"""
    web.loadDataWithBaseURL("https://${host.context.packageName}/", page, "text/html", "UTF-8", null)
  }

  private fun sizeToHost() {
    val web = webView ?: return
    val state = web.tag as ViewState
    state.layoutFrame = Frame(0.0, 0.0, host.width / state.density.toDouble(), host.height / state.density.toDouble())
    web.measure(View.MeasureSpec.makeMeasureSpec(host.width, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(host.height, View.MeasureSpec.EXACTLY))
    web.layout(0, 0, host.width, host.height)
  }

  override fun onViewAttachedToWindow(view: View) = attach()
  override fun onViewDetachedFromWindow(view: View) = detach()

  private fun detach() {
    val web = webView ?: return
    webView = null
    host.removeView(web)
    web.stopLoading()
    web.destroy()
  }

  fun dispose() {
    host.removeOnAttachStateChangeListener(this)
    host.removeOnLayoutChangeListener(onLayout)
    detach()
  }
}
