package com.margelo.nitro.app.wonderaccessibility

import android.os.Build
import android.os.Bundle
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.TextView
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callSync
import com.margelo.nitro.renderer.GestureHost
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView
import java.util.WeakHashMap

class HybridWonderAccessibility : HybridWonderAccessibilitySpec() {
  private val pinches = WeakHashMap<GestureHost, PinchObserver>()

  companion object : HybridWonderAccessibilitySpec.Companion {
    override fun constructor() = HybridWonderAccessibility()
  }

  override fun prefersReducedMotion(): Boolean =
    Build.VERSION.SDK_INT >= 26 && !android.animation.ValueAnimator.areAnimatorsEnabled()

  override fun setButton(view: HybridViewSpec, label: String, selected: Boolean, activate: Callback<() -> Unit>?) {
    val host = (view as NativeView).nativeState.view
    host.importantForAccessibility = if (activate == null) View.IMPORTANT_FOR_ACCESSIBILITY_AUTO else View.IMPORTANT_FOR_ACCESSIBILITY_YES
    if (Build.VERSION.SDK_INT >= 28) host.isScreenReaderFocusable = activate != null
    host.accessibilityDelegate = if (activate == null) null else object : View.AccessibilityDelegate() {
      override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
        super.onInitializeAccessibilityNodeInfo(host, info)
        info.className = Button::class.java.name
        info.contentDescription = label.ifEmpty { textIn(host).joinToString(", ") }
        info.isFocusable = true
        info.isClickable = true
        info.isSelected = selected
        info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK)
      }

      override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
        if (action == AccessibilityNodeInfo.ACTION_CLICK) {
          activate.callSync()
          return true
        }
        return super.performAccessibilityAction(host, action, args)
      }
    }
  }

  private fun textIn(view: View): List<String> {
    if (view.visibility != View.VISIBLE || view.alpha == 0f) return emptyList()
    if (view is TextView) return listOf(view.text.toString()).filter { it.isNotEmpty() }
    if (view !is ViewGroup) return emptyList()
    return (0 until view.childCount).flatMap { textIn(view.getChildAt(it)) }
  }

  override fun setPinch(view: HybridViewSpec, listener: Callback<(Double, Double, Boolean) -> Unit>?) {
    val native = (view as NativeView).nativeState.view
    val host = native as? GestureHost ?: return
    val previous = pinches.remove(host)
    if (previous != null && host.observeTouch === previous.dispatch) host.observeTouch = previous.original
    if (listener == null) return
    val pinch = PinchObserver(native, host.observeTouch, listener)
    pinches[host] = pinch
    host.observeTouch = pinch.dispatch
  }
}

private class PinchObserver(
  view: View,
  val original: ((MotionEvent) -> Unit)?,
  val listener: Callback<(Double, Double, Boolean) -> Unit>,
) {
  private var scale = 1.0
  private val density = view.resources.displayMetrics.density
  private val detector = ScaleGestureDetector(view.context, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
    override fun onScaleBegin(detector: ScaleGestureDetector): Boolean {
      scale = 1.0
      listener.callSync(scale, (detector.focusY / density).toDouble(), false)
      return true
    }
    override fun onScale(detector: ScaleGestureDetector): Boolean {
      scale *= detector.scaleFactor
      listener.callSync(scale, (detector.focusY / density).toDouble(), false)
      return true
    }
    override fun onScaleEnd(detector: ScaleGestureDetector) {
      listener.callSync(scale, (detector.focusY / density).toDouble(), true)
    }
  }).apply { isQuickScaleEnabled = false }
  val dispatch: (MotionEvent) -> Unit = { event ->
    detector.onTouchEvent(event)
    original?.invoke(event)
  }
}
