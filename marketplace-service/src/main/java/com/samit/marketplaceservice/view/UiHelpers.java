package com.samit.marketplaceservice.view;

import com.samit.marketplaceservice.security.ClientHandoff;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Display helpers for the Thymeleaf pages, used as ${@ui.method(...)}.
 * Labels, icons and status colours mirror marketplace-client/src/utils/constants.js
 * and components/StatusBadge.jsx so both UIs present data the same way.
 */
@Component("ui")
public class UiHelpers {

    public record Option(String id, String label, String icon) {
    }

    private static final List<Option> CATEGORIES = List.of(
            new Option("ELECTRONICS", "Electronics", "💻"),
            new Option("FASHION", "Fashion", "👟"),
            new Option("HOME_GARDEN", "Home & Garden", "🪴"),
            new Option("SPORTS", "Sporting Goods", "🚲"),
            new Option("TOYS", "Toys & Hobbies", "🧸"),
            new Option("BOOKS", "Books & Media", "📚"),
            new Option("COLLECTIBLES", "Collectibles & Art", "🏺"),
            new Option("AUTOMOTIVE", "Auto & Parts", "🚗"),
            new Option("OTHER", "Other", "📦"));

    private static final List<Option> CONDITIONS = List.of(
            new Option("NEW", "New", null),
            new Option("OPEN_BOX", "Open box", null),
            new Option("REFURBISHED", "Refurbished", null),
            new Option("USED", "Used", null));

    private static final List<String> PRODUCT_STATUSES = List.of("ACTIVE", "INACTIVE", "DISCONTINUED");

    private static final Map<String, String> TONES = Map.ofEntries(
            Map.entry("ACTIVE", "success"),
            Map.entry("DELIVERED", "success"),
            Map.entry("PROCESSING", "info"),
            Map.entry("SHIPPED", "info"),
            Map.entry("PLACED", "warning"),
            Map.entry("INACTIVE", "neutral"),
            Map.entry("DISCONTINUED", "neutral"),
            Map.entry("SUSPENDED", "danger"),
            Map.entry("CANCELLED", "danger"));

    private final ClientHandoff handoff;

    public UiHelpers(ClientHandoff handoff) {
        this.handoff = handoff;
    }

    private static final DateTimeFormatter DATE =
            DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.CANADA).withZone(ZoneId.systemDefault());

    /** The React storefront, for links that only exist there (e.g. Seller Studio). */
    public String shopUrl() {
        return handoff.clientUrl();
    }

    public List<Option> categories() {
        return CATEGORIES;
    }

    public List<Option> conditions() {
        return CONDITIONS;
    }

    public List<String> productStatuses() {
        return PRODUCT_STATUSES;
    }

    public String categoryLabel(String id) {
        return find(CATEGORIES, id).map(Option::label).orElse(label(id));
    }

    public String categoryIcon(String id) {
        return find(CATEGORIES, id).map(Option::icon).orElse("📦");
    }

    public String conditionLabel(String id) {
        return find(CONDITIONS, id).map(Option::label).orElse(label(id));
    }

    /** Badge colour for a product, seller or order status. */
    public String tone(Object status) {
        return TONES.getOrDefault(String.valueOf(status), "neutral");
    }

    /** "OPEN_BOX" -> "Open box". */
    public String label(Object value) {
        if (value == null) {
            return "";
        }
        String text = value.toString().replace('_', ' ').toLowerCase(Locale.ROOT);
        return text.isEmpty() ? text : Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }

    public String price(BigDecimal amount) {
        if (amount == null) {
            return "";
        }
        return NumberFormat.getCurrencyInstance(Locale.CANADA).format(amount.setScale(2, RoundingMode.HALF_UP));
    }

    public String date(Instant instant) {
        return instant == null ? "" : DATE.format(instant);
    }

    /** Short, readable order reference, e.g. "#C29DC17A". */
    public String shortId(String id) {
        if (id == null || id.isEmpty()) {
            return "";
        }
        return "#" + id.substring(Math.max(0, id.length() - 8)).toUpperCase(Locale.ROOT);
    }

    /** Same generated gradient the React client uses when a listing has no photo. */
    public String placeholderStyle(String id) {
        int hue = 7;
        for (char c : (id == null ? "" : id).toCharArray()) {
            hue = (hue * 31 + c) % 360;
        }
        return "background: radial-gradient(circle at 30% 25%, hsl(" + hue + " 60% 93%), hsl("
                + (hue + 30) % 360 + " 42% 80%))";
    }

    public String initial(String name) {
        return name == null || name.isBlank() ? "?" : name.trim().substring(0, 1).toUpperCase(Locale.ROOT);
    }

    private static java.util.Optional<Option> find(List<Option> options, String id) {
        return options.stream().filter(o -> o.id().equals(id)).findFirst();
    }
}
