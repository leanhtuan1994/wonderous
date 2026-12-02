package com.leanhtuan.wonderous

import android.content.res.Configuration
import android.os.Bundle
import com.margelo.nitro.app.wondermedia.MediaViewerDialog
import com.margelo.nitroui.runtime.NitroActivity

class MainActivity : NitroActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    MediaViewerDialog.updateOrientation(this)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    MediaViewerDialog.updateOrientation(this)
  }
}
