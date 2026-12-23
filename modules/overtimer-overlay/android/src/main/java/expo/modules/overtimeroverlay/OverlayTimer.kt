package expo.modules.overtimeroverlay

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class TimerRecord : Record {
  @Field val key: String = ""
  @Field val label: String = ""
  @Field val totalMs: Double = 0.0
  @Field val remainingMs: Double = 0.0
  @Field val status: String = "idle"
  @Field val endTime: Double = 0.0
  @Field val alerting: Boolean = false
  @Field val floatVisible: Boolean = false
  @Field val startCount: Int = 0
}

class SyncPayload : Record {
  @Field val enabled: Boolean = false
  @Field val vibrateOnFinish: Boolean = false
  @Field val seeThrough: Boolean = false
  @Field val notificationTitle: String = ""
  @Field val notificationBody: String = ""
  @Field val restartLabel: String = "Restart"
  @Field val menuResetLabel: String = "Reset"
  @Field val menuResetCounterLabel: String = "Reset ×"
  @Field val menuCloseLabel: String = "Close"
  @Field val timers: List<TimerRecord> = emptyList()
}

data class OverlayTimer(
  val key: String,
  val label: String,
  val totalMs: Long,
  var remainingMs: Long,
  var status: String,
  var endTime: Long,
  var alerting: Boolean,
  var floatVisible: Boolean,
  val startCount: Int,
) {
  val isFinished get() = status == "finished"
  val isRunning get() = status == "running"

  fun toEvent(action: String): Map<String, Any?> = mapOf(
    "action" to action,
    "key" to key,
    "status" to status,
    "remainingMs" to remainingMs.toDouble(),
    "endTime" to endTime.toDouble(),
    "alerting" to alerting,
    "floatVisible" to floatVisible,
  )

  companion object {
    fun from(r: TimerRecord) = OverlayTimer(
      key = r.key,
      label = r.label,
      totalMs = r.totalMs.toLong(),
      remainingMs = r.remainingMs.toLong(),
      status = r.status,
      endTime = r.endTime.toLong(),
      alerting = r.alerting,
      floatVisible = r.floatVisible,
      startCount = r.startCount,
    )
  }
}
