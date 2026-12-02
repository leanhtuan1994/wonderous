package com.margelo.nitro.app.wondermedia

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.RectF
import android.net.Uri
import android.view.GestureDetector
import android.view.Gravity
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.ProgressBar
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.abs

@SuppressLint("ViewConstructor")
internal class ZoomPhotoView(context: Context) : FrameLayout(context) {
  private val image = ImageView(context).apply { scaleType = ImageView.ScaleType.MATRIX }
  private val loading = ProgressBar(context)
  private val retry = Button(context).apply {
    text = if (resources.configuration.locales[0].language == "zh") "重试" else "Retry"
    visibility = GONE
  }
  private val transform = Matrix()
  internal var onPage: ((Int) -> Unit)? = null
  private var zoom = 1f
  private var startX = 0f
  private var startY = 0f
  private var mayPage = false
  @Volatile private var request: HttpURLConnection? = null

  private val pinch = ScaleGestureDetector(context, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
    override fun onScale(detector: ScaleGestureDetector): Boolean {
      val next = (zoom * detector.scaleFactor).coerceIn(1f, 5f)
      transform.postScale(next / zoom, next / zoom, detector.focusX, detector.focusY)
      zoom = next
      applyBounds()
      return true
    }
  })
  private val gestures = GestureDetector(context, object : GestureDetector.SimpleOnGestureListener() {
    override fun onDown(e: MotionEvent) = true
    override fun onDoubleTap(e: MotionEvent): Boolean {
      fitImage()
      return true
    }
    override fun onScroll(e1: MotionEvent?, e2: MotionEvent, distanceX: Float, distanceY: Float): Boolean {
      if (zoom > 1f && !pinch.isInProgress) {
        transform.postTranslate(-distanceX, -distanceY)
        applyBounds()
      }
      return true
    }
  })

  init {
    setBackgroundColor(Color.BLACK)
    addView(image, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    addView(loading, LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, Gravity.CENTER))
    addView(retry, LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, Gravity.CENTER))
    image.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> fitImage() }
  }

  fun load(uri: Uri) {
    loading.visibility = VISIBLE
    retry.visibility = GONE
    retry.setOnClickListener { load(uri) }
    Thread {
      val connection = URL(uri.toString()).openConnection() as HttpURLConnection
      request = connection
      try {
        connection.connectTimeout = 12000
        connection.readTimeout = 20000
        val bitmap = connection.inputStream.use { BitmapFactory.decodeStream(it) }
        post {
          if (!isAttachedToWindow) return@post
          loading.visibility = GONE
          if (bitmap == null) retry.visibility = VISIBLE
          else {
            image.setImageBitmap(bitmap)
            fitImage()
          }
        }
      } catch (_: IOException) {
        post {
          loading.visibility = GONE
          retry.visibility = VISIBLE
        }
      } finally {
        connection.disconnect()
        request = null
      }
    }.start()
  }

  private fun imageBounds(): RectF? {
    val picture = image.drawable ?: return null
    return RectF(0f, 0f, picture.intrinsicWidth.toFloat(), picture.intrinsicHeight.toFloat())
  }

  private fun fitImage() {
    val bounds = imageBounds() ?: return
    if (width == 0 || height == 0) return
    transform.setRectToRect(bounds, RectF(0f, 0f, width.toFloat(), height.toFloat()), Matrix.ScaleToFit.CENTER)
    zoom = 1f
    image.imageMatrix = transform
  }

  private fun applyBounds() {
    val bounds = imageBounds() ?: return
    transform.mapRect(bounds)
    fun correction(start: Float, end: Float, viewport: Float): Float = when {
      end - start <= viewport -> (viewport - start - end) / 2f
      start > 0f -> -start
      end < viewport -> viewport - end
      else -> 0f
    }
    transform.postTranslate(correction(bounds.left, bounds.right, width.toFloat()), correction(bounds.top, bounds.bottom, height.toFloat()))
    image.imageMatrix = transform
  }

  @SuppressLint("ClickableViewAccessibility")
  override fun onTouchEvent(event: MotionEvent): Boolean {
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        startX = event.x
        startY = event.y
        mayPage = zoom == 1f
      }
      MotionEvent.ACTION_POINTER_DOWN, MotionEvent.ACTION_CANCEL -> mayPage = false
      MotionEvent.ACTION_UP -> {
        val distance = event.x - startX
        if (mayPage && abs(distance) > 40 * resources.displayMetrics.density && abs(distance) > abs(event.y - startY)) {
          onPage?.invoke(if (distance < 0) 1 else -1)
          return true
        }
      }
    }
    pinch.onTouchEvent(event)
    gestures.onTouchEvent(event)
    return true
  }

  override fun onDetachedFromWindow() {
    request?.disconnect()
    super.onDetachedFromWindow()
  }
}
