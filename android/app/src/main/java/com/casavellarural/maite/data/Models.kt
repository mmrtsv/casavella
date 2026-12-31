package com.casavellarural.maite.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

// The shapes /api/maite/* returns (see maite-app/src/lib/types.ts, lib/maite.js asBooking, lib/booking.js settings)

@Serializable
data class Policy(val fullDays: Int? = null, val partialDays: Int? = null, val partialPct: Int = 0)

/** The travellers' details from the form on the web (/api/maite/guests) */
@Serializable
data class Travellers(val at: String = "", val people: List<Traveller> = emptyList())
@Serializable
data class Traveller(val name: String = "", val rows: List<TravellerRow> = emptyList())
@Serializable
data class TravellerRow(val k: String, val v: String)

@Serializable
data class Booking(
    val id: String, val stay: String, val first: String, val until: String, val kind: String, val title: String = "",
    val blocks: Boolean = true, val name: String = "", val email: String = "", val phone: String = "",
    val guests: Int? = null, val amount: Long? = null, val settled: Boolean = false, val refunded: Long = 0,
    val was: String = "", val source: String = "", val arrival: String = "", val notes: String = "",
    val stripe: String = "", val link: String = "", val checkin: String = "", val checkout: String = "",
    val docs: Boolean = false, val police: Boolean = false, val docsFolder: String = "", val ref: String = "",
    val formSent: String = "", val formDone: Boolean = false, val formPeople: Int = 0,
    val method: String = "", val memo: String = "", val policy: Policy? = null,
) {
    val key get() = "$stay|$id"
}

@Serializable
data class Stay(val id: String, val name: String, val short: String, val max: Int)

@Serializable
data class StayPrice(val base: Double, val weekend: Double? = null)

@Serializable
data class DayRule(val price: Double? = null, val min: Int? = null)

@Serializable
data class Tier(val nights: Int, val pct: Int)

@Serializable
data class Rules(
    val minNights: Int, val maxNights: Int, val minAdvance: Int, val maxAdvance: Int,
    val checkin: String, val checkout: String,
)

/** Closed unless Maite opens it: each opening is a day and a time ("2026-12-31T21:00"), each with `seats` */
@Serializable
data class RestaurantSettings(val online: Boolean = true, val maxParty: Int = 8, val minHours: Int = 2, val seats: Int = 15, val open: List<String> = emptyList())

/** A table on the restaurant's calendar (lib/restaurant.js asTable) */
@Serializable
data class Table(
    val id: String, val date: String, val time: String = "", val people: Int? = null, val name: String = "", val phone: String = "",
    val email: String = "", val notes: String = "", val source: String = "", val lang: String = "",
    val cancelled: Boolean = false, val link: String = "",
    /** Cents the table paid, noted in Maite after the meal */
    val paid: Long? = null,
)

@Serializable
data class TablesResponse(val configured: Boolean = true, val tables: List<Table> = emptyList())

@Serializable
data class TableResponse(val table: Table)

@Serializable
data class Settings(
    val stays: Map<String, StayPrice>,
    val days: Map<String, Map<String, DayRule>> = emptyMap(),
    val discounts: List<Tier> = emptyList(),
    val rules: Rules,
    val cancel: Policy,
    val restaurant: RestaurantSettings = RestaurantSettings(),
    val policy: String? = null,
)

@Serializable
data class BookingsResponse(val user: String = "", val stays: List<Stay>, val bookings: List<Booking>, val errors: List<StayError> = emptyList())

@Serializable
data class StayError(val stay: String, val error: String)

@Serializable
data class BookingResponse(val booking: Booking)

@Serializable
data class Feat(val icon: String, val text: String)

@Serializable
data class StayContent(val kind: String, val name: String, val desc: String, val feats: List<Feat>, val max: Int, val photos: List<String>)

@Serializable
data class Content(
    val stays: Map<String, StayContent>, val icons: Map<String, String>, val iconNames: Map<String, String> = emptyMap(),
    val library: List<String> = emptyList(), val uploads: Boolean = false,
)

@Serializable
data class PayMethod(val type: String = "", val brand: String = "", val last4: String = "", val wallet: String = "", val country: String = "", val bank: String = "")

@Serializable
data class Payment(
    val status: String = "", val amount: Long = 0, val received: Long = 0, val refunded: Long = 0, val created: Long = 0,
    val receipt: String = "", val livemode: Boolean = false, val link: String = "", val method: PayMethod = PayMethod(),
)

@Serializable
data class Quote(val total: Long = 0)

@Serializable
data class Email(val id: String, val name: String, @kotlinx.serialization.SerialName("for") val audience: String, val `when`: String, val subject: String, val html: String, val text: String)

@Serializable
data class Emails(val emails: List<Email>)

@Serializable
data class DaysResponse(val days: Map<String, Map<String, DayRule>>)

@Serializable
data class CancelResponse(val refunded: Long = 0)

// Xarxes socials
@Serializable
data class Published(val at: String, val url: String = "", val media: String? = null, val image: String? = null, val hand: Boolean = false, val google: GooglePost? = null)

/** The same post on the Google listing (lib/gbp.js): its link, or why Google turned it down */
@Serializable
data class GooglePost(val at: String = "", val url: String = "", val error: String = "")

/** One image of a post: the post itself, or a slide after it in a carousel */
@Serializable
data class Slide(val tpl: String, val v: Int = 0, val photo: String = "", val texts: List<String?>? = null) {
    fun body() = mapOf("tpl" to tpl, "v" to v, "photo" to photo, "texts" to texts)
}

/** slides: the images after the first, when the post is a carousel. story: a story (never in the grid). menu: the values of a
 *  menu made in Nova publicació › Menú (true on older ones), read with ui.social menuValues; pack: on its stories (the announcement
 *  and the menu), the id of its post */
@Serializable
data class SocialPost(val id: String, val tpl: String, val v: Int = 0, val photo: String = "", val texts: List<String?>? = null, val slides: List<Slide>? = null, val story: Boolean = false, val menu: JsonElement? = null, val pack: String? = null, val at: String = "", val date: String? = null, val published: Published? = null, val schedule: Schedule? = null,
    val auto: Auto? = null, val link: String? = null, val hand: Hand? = null, val remind: Boolean? = null, val whatsapp: Sent? = null)

/** When a menu was sent to the WhatsApp broadcast list (Envia per WhatsApp) */
@Serializable
data class Sent(val at: String = "")

/** Made by Maite's own plan (lib/plan.js): its week, a weekly post or a menu's reminder (kind), why it is there, whether the owner
 *  changed it (touched) and the day it had before it moved for one of the owner's posts (moved) */
@Serializable
data class Auto(val week: String, val kind: String = "plan", val key: String = "", val topic: String = "", val why: String = "", val touched: Boolean = false, val moved: String? = null, val menu: String? = null, val service: String? = null)

/** A story that waits for the owner to post it with its link sticker, and goes out without it grace minutes later (never, when null) */
@Serializable
data class Hand(val grace: Int? = null)

/** The plan's settings and weeks (/api/maite/plan). render: the server draws the images. ai: Claude writes the words */
@Serializable
data class PlanWeek(val made: String = "", val by: String = "", val approved: Approved? = null, val deadline: String = "")
@Serializable
data class Approved(val at: String = "", val by: String = "")
@Serializable
data class Plan(val on: Boolean = true, val posts: Int = 3, val stories: Int = 1, val hand: Boolean = true, val grace: Int? = 180, val menus: Boolean = true,
    val weeks: Map<String, PlanWeek> = emptyMap(), val render: Boolean = false, val ai: Boolean = false, val bot: Bot? = null)
/** The story robot (story-bot/), which posts the stories with the link sticker: whether it is running, as which account, its last error */
@Serializable
data class Bot(val alive: Boolean = false, val seen: String = "", val user: String = "", val error: String = "")
@Serializable
data class PlanResponse(val plan: Plan, val social: Social)

/** A post programmed for a moment: its JPEGs are already uploaded (images, for a carousel) and lib/instagram.js publishes it when due */
@Serializable
data class Schedule(val at: String, val image: String = "", val images: List<String>? = null, val error: String? = null, val auto: Boolean = false, val renderError: String? = null, val stale: Boolean = false)

/** templates: the words changed on each template, which new posts start from (null keeps the template's) */
@Serializable
data class Social(val posts: List<SocialPost> = emptyList(), val copies: Map<String, String> = emptyMap(), val templates: Map<String, List<String?>> = emptyMap(), val ai: Boolean = false,
    val drafts: List<MenuDraft> = emptyList())

/** A menu being made in Restaurant › Menús and not saved yet: nothing opens or goes out from it. menu: its values (ui/social Menu) */
@Serializable
data class MenuDraft(val id: String, val menu: JsonElement? = null, val copy: String = "", val stories: DraftStories = DraftStories(), val at: String = "", val by: String = "")
@Serializable
data class DraftStories(val story: Boolean = true, val storyMenu: Boolean = true)

@Serializable
data class CaptionOption(val caption: String, val hashtags: String = "")

@Serializable
data class CaptionOptions(val options: List<CaptionOption>)

/** A post or story Claude made from a description (/api/maite/social-make): the template, its photo and words, and the caption */
@Serializable
data class Made(val tpl: String, val photo: String = "", val texts: List<String?> = emptyList(), val slides: List<Slide> = emptyList(), val caption: String = "", val hashtags: String = "")

@Serializable
data class MadeOptions(val options: List<Made>)

@Serializable
data class LiveMedia(val id: String, val at: String, val url: String = "", val image: String = "", val caption: String = "")

@Serializable
data class Insta(val connected: Boolean = false, val username: String? = null, val detail: String? = null, val media: List<LiveMedia> = emptyList())

@Serializable
data class PhotoResponse(val src: String)

@Serializable
data class ErrorBody(val error: String = "", val detail: JsonElement? = null, val with: List<Booking> = emptyList())
