// OVERHAUL-08A: KnPlayBilling legacy module sources (PBL 9.1.0 AAR: 0 `.so`, 0 manifest edits).
// One in-flight purchase promise (duplicates get "busy"); tokens go to JS only, never logged.
const moduleKt = (pkg) => `package ${pkg}

import android.app.Activity
import com.android.billingclient.api.*
import com.android.billingclient.api.BillingClient.BillingResponseCode
import com.facebook.react.bridge.*
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean

// kn-play-billing: Studio Unlock one-time product (OVERHAUL-08A).
class KnPlayBillingModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx), PurchasesUpdatedListener {
  companion object { const val NAME = "KnPlayBilling" }
  private val lock = Any()
  private var billingClient: BillingClient? = null
  private var pendingPurchasePromise: Promise? = null
  private var pendingPurchaseSku: String? = null
  private val products = ConcurrentHashMap<String, ProductDetails>()
  override fun getName(): String = NAME

  private val client: BillingClient
    get() = synchronized(lock) {
      billingClient ?: BillingClient.newBuilder(ctx)
        .setListener(this)
        .enablePendingPurchases(
          PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()
        )
        .enableAutoServiceReconnection()
        .build()
        .also { billingClient = it }
    }

  private fun map(vararg pairs: Pair<String, Any?>): WritableMap = Arguments.createMap().apply {
    for ((k, v) in pairs) when (v) {
      is Int -> putInt(k, v); is Boolean -> putBoolean(k, v); null -> putNull(k); else -> putString(k, v.toString())
    }
  }

  private fun settle(result: WritableMap) {
    val promise = synchronized(lock) {
      pendingPurchasePromise.also { pendingPurchasePromise = null; pendingPurchaseSku = null }
    }
    promise?.resolve(result)
  }

  private fun ensureConnected(onReady: (Boolean, Int, String) -> Unit) {
    val c = client
    if (c.isReady) { onReady(true, BillingResponseCode.OK, "ready"); return }
    val done = AtomicBoolean(false)
    c.startConnection(object : BillingClientStateListener {
      override fun onBillingSetupFinished(result: BillingResult) {
        if (done.compareAndSet(false, true))
          onReady(result.responseCode == BillingResponseCode.OK, result.responseCode, result.debugMessage)
      }
      override fun onBillingServiceDisconnected() {
        if (done.compareAndSet(false, true))
          onReady(false, BillingResponseCode.SERVICE_DISCONNECTED, "Service disconnected")
      }
    })
  }

  private fun acknowledgeIfNeeded(purchase: Purchase, done: (Boolean) -> Unit) {
    if (purchase.isAcknowledged) { done(true); return }
    val params = AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.purchaseToken).build()
    client.acknowledgePurchase(params) { res -> done(res.responseCode == BillingResponseCode.OK) }
  }

  @Suppress("DEPRECATION")
  private fun priceOf(pd: ProductDetails): String? =
    pd.oneTimePurchaseOfferDetailsList?.firstOrNull()?.formattedPrice
      ?: pd.oneTimePurchaseOfferDetails?.formattedPrice

  private fun queryDetails(sku: String, cb: (ProductDetails?, Int, String) -> Unit) {
    val product = QueryProductDetailsParams.Product.newBuilder()
      .setProductId(sku).setProductType(BillingClient.ProductType.INAPP).build()
    val params = QueryProductDetailsParams.newBuilder().setProductList(listOf(product)).build()
    client.queryProductDetailsAsync(params) { billingResult: BillingResult, queryProductDetailsResult: QueryProductDetailsResult ->
      val pd = queryProductDetailsResult.productDetailsList.firstOrNull { it.productId == sku }
      val ok = billingResult.responseCode == BillingResponseCode.OK && pd != null
      if (ok && pd != null) products[sku] = pd
      cb(if (ok) pd else null, billingResult.responseCode, billingResult.debugMessage)
    }
  }

  /** Owned (PURCHASED) purchase for sku, plus whether a PENDING one exists. */
  private fun queryOwned(sku: String, cb: (Int, Purchase?, Boolean) -> Unit) {
    val params = QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build()
    client.queryPurchasesAsync(params) { res, purchases ->
      val mine = purchases.filter { it.products.contains(sku) }
      val owned = mine.firstOrNull { it.purchaseState == Purchase.PurchaseState.PURCHASED }
      cb(res.responseCode, owned, mine.any { it.purchaseState == Purchase.PurchaseState.PENDING })
    }
  }

  private fun settleOwned(sku: String) = queryOwned(sku) { _, p, _ ->
    if (p == null) settle(map("status" to "error", "message" to "Owned purchase not found"))
    else acknowledgeIfNeeded(p) { ok -> settle(purchased(p, ok)) }
  }

  private fun purchased(p: Purchase, acked: Boolean): WritableMap = if (acked)
    map("status" to "purchased", "purchaseToken" to p.purchaseToken) else map("status" to "error", "message" to "Acknowledge failed")

  @ReactMethod
  fun initConnection(promise: Promise) = ensureConnected { ok, code, message ->
    promise.resolve(map("ok" to ok, "code" to code, "message" to message))
  }

  @ReactMethod
  fun fetchProduct(sku: String, promise: Promise) = ensureConnected { ok, code, message ->
    if (!ok) { promise.resolve(map("ok" to false, "code" to code, "message" to message)); return@ensureConnected }
    queryDetails(sku) { pd, c, m ->
      if (pd == null) promise.resolve(map("ok" to false, "code" to c, "message" to m))
      else promise.resolve(map("ok" to true, "sku" to sku, "formattedPrice" to priceOf(pd), "title" to pd.title))
    }
  }

  @ReactMethod
  fun requestPurchase(sku: String, promise: Promise) {
    val activity = ctx.currentActivity
    if (activity == null) return promise.resolve(map("status" to "unavailable", "message" to "No active activity"))
    synchronized(lock) {
      if (pendingPurchasePromise != null) return promise.resolve(map("status" to "busy"))
      pendingPurchasePromise = promise; pendingPurchaseSku = sku
    }
    ensureConnected { ok, code, message ->
      if (!ok) { settle(map("status" to "unavailable", "code" to code, "message" to message)); return@ensureConnected }
      val cached = products[sku]
      if (cached != null) launch(activity, sku, cached)
      else queryDetails(sku) { pd, c, m ->
        if (pd == null) settle(map("status" to "unavailable", "code" to c, "message" to m)) else launch(activity, sku, pd)
      }
    }
  }

  private fun launch(activity: Activity, sku: String, pd: ProductDetails) {
    val params = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(pd)
    val token = pd.oneTimePurchaseOfferDetailsList?.firstOrNull()?.offerToken
    if (!token.isNullOrBlank()) params.setOfferToken(token)
    val flow = BillingFlowParams.newBuilder().setProductDetailsParamsList(listOf(params.build())).build()
    activity.runOnUiThread {
      val res = client.launchBillingFlow(activity, flow)
      when (res.responseCode) {
        BillingResponseCode.OK -> Unit
        BillingResponseCode.ITEM_ALREADY_OWNED -> settleOwned(sku)
        else -> settle(map("status" to "unavailable", "code" to res.responseCode, "message" to res.debugMessage))
      }
    }
  }

  override fun onPurchasesUpdated(billingResult: BillingResult, purchases: MutableList<Purchase>?) {
    val sku = synchronized(lock) { pendingPurchaseSku }
    when (billingResult.responseCode) {
      BillingResponseCode.USER_CANCELED -> settle(map("status" to "cancelled"))
      BillingResponseCode.ITEM_ALREADY_OWNED ->
        if (sku != null) settleOwned(sku) else settle(map("status" to "error", "message" to "No pending sku"))
      BillingResponseCode.OK -> {
        val p = purchases?.firstOrNull { sku != null && it.products.contains(sku) } ?: purchases?.firstOrNull()
        // PURCHASED is acknowledged even with no waiting promise (a late PENDING completion).
        if (p != null && p.purchaseState == Purchase.PurchaseState.PURCHASED)
          acknowledgeIfNeeded(p) { ok -> settle(purchased(p, ok)) }
        else if (p != null && p.purchaseState == Purchase.PurchaseState.PENDING) settle(map("status" to "pending"))
        else settle(map("status" to "error", "message" to "No purchase returned"))
      }
      BillingResponseCode.SERVICE_UNAVAILABLE, BillingResponseCode.BILLING_UNAVAILABLE,
      BillingResponseCode.SERVICE_DISCONNECTED, BillingResponseCode.NETWORK_ERROR ->
        settle(map("status" to "unavailable", "code" to billingResult.responseCode, "message" to billingResult.debugMessage))
      else ->
        settle(map("status" to "error", "code" to billingResult.responseCode, "message" to billingResult.debugMessage))
    }
  }

  @ReactMethod
  fun restorePurchases(sku: String, promise: Promise) = ensureConnected { ok, code, _ ->
    if (!ok) { promise.resolve(map("status" to "unavailable", "owned" to false, "code" to code)); return@ensureConnected }
    queryOwned(sku) { resCode, p, pending ->
      when {
        resCode != BillingResponseCode.OK ->
          promise.resolve(map("status" to "unavailable", "owned" to false, "code" to resCode))
        p != null -> acknowledgeIfNeeded(p) { _ ->
          promise.resolve(map("status" to "ok", "owned" to true, "purchaseToken" to p.purchaseToken))
        }
        pending -> promise.resolve(map("status" to "ok", "owned" to false, "pending" to true))
        else -> promise.resolve(map("status" to "ok", "owned" to false))
      }
    }
  }

  override fun invalidate() {
    synchronized(lock) {
      billingClient?.endConnection()
      billingClient = null; pendingPurchasePromise = null; pendingPurchaseSku = null
    }
    super.invalidate()
  }
}
`;

const packageKt = (pkg) => `package ${pkg}

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

// kn-play-billing: registers KnPlayBillingModule (legacy module via the New Architecture interop).
class KnPlayBillingPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == KnPlayBillingModule.NAME) KnPlayBillingModule(reactContext) else null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    val n = KnPlayBillingModule.NAME
    mapOf(n to ReactModuleInfo(n, KnPlayBillingModule::class.java.name, false, false, false, false))
  }
}
`;

module.exports = { moduleKt, packageKt };
