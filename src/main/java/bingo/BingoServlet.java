package bingo;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class BingoServlet extends HttpServlet {
  private static final String ALPHABET = "abcdefghijkmnopqrstuvwxyz23456789";
  private static final int BODY_LIMIT = 64 * 1024;
  private static final SecureRandom RANDOM = new SecureRandom();

  private final Store store;
  private final Map<String, Hit> hits = new java.util.concurrent.ConcurrentHashMap<>();

  public BingoServlet(Store store) {
    this.store = store;
  }

  @Override
  protected void service(HttpServletRequest request, HttpServletResponse response) throws IOException {
    try {
      handle(request, response);
    } catch (HttpError error) {
      fail(response, error.status, error.getMessage());
    } catch (Exception error) {
      String message = error.getMessage();
      fail(response, 500, message == null || message.isBlank() ? "Request failed" : message);
    }
  }

  private void handle(HttpServletRequest request, HttpServletResponse response) throws Exception {
    List<String> segments = segments(request);
    String method = request.getMethod();
    if ("POST".equals(method) && segments.size() == 1 && "events".equals(segments.get(0))) {
      send(response, 0, Map.of("ok", true), 200, null);
      return;
    }
    if ("POST".equals(method) && segments.size() == 1 && "cards".equals(segments.get(0))) {
      create(request, response);
      return;
    }
    String slug = segments.size() > 1 ? segments.get(1) : "";
    boolean cardRoute = segments.size() > 0 && "cards".equals(segments.get(0)) && !slug.isEmpty();
    Map<String, String> jar = cookies(request);
    String extra = segments.size() > 2 ? segments.get(2) : "";
    String tail = segments.size() > 3 ? segments.get(3) : "";

    if (cardRoute && "GET".equals(method) && segments.size() == 2) {
      Store.Db db = store.load();
      Store.Card card = db.cards.get(slug);
      if (card == null) fail(response, 404, "Card not found.");
      else send(response, 0, view(card, false), 200, null);
      return;
    }
    if (cardRoute && "GET".equals(method) && "manage".equals(extra) && segments.size() == 3) {
      Store.Db db = store.load();
      Store.Card card = db.cards.get(slug);
      if (card == null) fail(response, 404, "Card not found.");
      else if (!Store.tokenMatches(card, jar.get("bk_" + slug))) fail(response, 401, "Private");
      else send(response, 0, view(card, true), 200, null);
      return;
    }
    if (cardRoute && "POST".equals(method) && "session".equals(extra) && segments.size() == 3) {
      JsonNode body = readBody(request);
      Store.Db db = store.load();
      Store.Card card = db.cards.get(slug);
      if (card == null) {
        fail(response, 404, "Card not found.");
        return;
      }
      String token = text(body.get("token"));
      if (!Store.tokenMatches(card, token)) {
        fail(response, 403, "That key does not match this card.");
        return;
      }
      send(response, 0, view(card, true), 200, ownerCookie(slug, token));
      return;
    }
    if (cardRoute && "PATCH".equals(method) && segments.size() == 2) {
      JsonNode body = readBody(request);
      String cookieToken = jar.get("bk_" + slug);
      Result result = store.mutate(() -> {
        Store.Db db = store.load();
        Store.Card card = db.cards.get(slug);
        if (card == null) return Result.error(404, "Card not found.");
        String token = tokenOf(body.get("token"), cookieToken);
        if (!Store.tokenMatches(card, token)) return Result.error(403, "That key does not match this card.");
        if (body.has("nickname") && !body.get("nickname").isNull()) {
          String nickname = clean(body.get("nickname"), 24);
          if (nickname.isEmpty()) return Result.error(400, "Add a nickname first.");
          if (card.title != null && card.title.equals(Core.defaultTitle(card.nickname))) card.title = Core.defaultTitle(nickname);
          card.nickname = nickname;
        }
        if (body.has("theme") && !body.get("theme").isNull()) {
          String theme = body.get("theme").isTextual() ? body.get("theme").asText() : "";
          if (!Core.THEMES.contains(theme)) return Result.error(400, "Pick a theme.");
          card.theme = theme;
        }
        store.save(db);
        return Result.card(card, token);
      });
      if (result.error != null) fail(response, result.status, result.error);
      else send(response, 0, view(result.card, true), 200, ownerCookie(slug, result.token));
      return;
    }
    if (cardRoute && "DELETE".equals(method) && segments.size() == 2) {
      String token = jar.get("bk_" + slug);
      Result result = store.mutate(() -> {
        Store.Db db = store.load();
        Store.Card card = db.cards.get(slug);
        if (card == null) return Result.error(404, "Card not found.");
        if (!Store.tokenMatches(card, token)) return Result.error(403, "That key does not match this card.");
        db.cards.remove(slug);
        store.save(db);
        return Result.ok();
      });
      if (result.error != null) fail(response, result.status, result.error);
      else send(response, 0, Map.of("ok", true), 200, "bk_" + slug + "=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0");
      return;
    }
    if (cardRoute && "POST".equals(method) && "report".equals(extra) && segments.size() == 3) {
      JsonNode body = readBody(request);
      String reason = clean(body.get("reason"), 500);
      if (reason.length() < 2) {
        fail(response, 400, "Tell us what is wrong.");
        return;
      }
      Result result = store.mutate(() -> {
        Store.Db db = store.load();
        Store.Card card = db.cards.get(slug);
        if (card == null) return Result.error(404, "Card not found.");
        Store.Report report = new Store.Report();
        report.reason = reason;
        report.at = System.currentTimeMillis();
        card.reports.add(report);
        if (card.reports.size() > 20) card.reports = new ArrayList<>(card.reports.subList(card.reports.size() - 20, card.reports.size()));
        store.save(db);
        return Result.ok();
      });
      if (result.error != null) fail(response, result.status, result.error);
      else send(response, 0, Map.of("ok", true), 200, null);
      return;
    }
    if (cardRoute && "POST".equals(method) && "predictions".equals(extra) && segments.size() == 3) {
      JsonNode body = readBody(request);
      String content = clean(body.get("content"), 80);
      if (content.length() < 2) {
        fail(response, 400, "Write at least 2 characters.");
        return;
      }
      String ip = clientIp(request);
      String cookieToken = jar.get("bk_" + slug);
      Result result = store.mutate(() -> {
        Store.Db db = store.load();
        Store.Card card = db.cards.get(slug);
        if (card == null) return Result.error(404, "Card not found.");
        if (truthy(body.get("asOwner"))) {
          String token = tokenOf(body.get("token"), cookieToken);
          if (!Store.tokenMatches(card, token)) return Result.error(403, "That key does not match this card.");
          Integer position = jsIndex(body.get("position"), !body.has("position"));
          if (position == null || position < 0 || position > 24 || position == 12) return Result.error(400, "Pick an open square.");
          if (card.occupied().contains(position)) return Result.error(400, "That square is taken.");
          card.predictions.add(prediction(content, card.nickname, "approved", position, position));
          store.save(db);
          return Result.card(card, token);
        }
        if (limited(ip, slug)) return Result.error(429, "Too many predictions from this browser. Try again later.");
        Integer requested = jsIndex(body.get("position"), !body.has("position"));
        if (requested == null || requested < 0 || requested > 24 || requested == 12) requested = null;
        Store.Prediction item = prediction(content, clean(body.get("contributorName"), 24), "pending", null, requested);
        card.predictions.add(item);
        store.save(db);
        return Result.ok();
      });
      if (result.error != null) fail(response, result.status, result.error);
      else if (result.card != null) send(response, 0, view(result.card, true), 200, ownerCookie(slug, result.token));
      else send(response, 0, Map.of("ok", true), 200, null);
      return;
    }
    if (cardRoute && "POST".equals(method) && "predictions".equals(extra) && segments.size() == 4) {
      JsonNode body = readBody(request);
      String cookieToken = jar.get("bk_" + slug);
      Result result = store.mutate(() -> {
        Store.Db db = store.load();
        Store.Card card = db.cards.get(slug);
        if (card == null) return Result.error(404, "Card not found.");
        String token = tokenOf(body.get("token"), cookieToken);
        if (!Store.tokenMatches(card, token)) return Result.error(403, "That key does not match this card.");
        Store.Prediction item = null;
        for (Store.Prediction row : card.predictions) if (tail.equals(row.id)) item = row;
        if (item == null) return Result.error(404, "Prediction not found.");
        String action = body.has("action") && body.get("action").isTextual() ? body.get("action").asText() : "";
        if ("approve".equals(action)) {
          if (!"pending".equals(item.status)) return Result.error(400, "That prediction is not waiting.");
          Integer position = item.requestedPosition;
          Set<Integer> taken = card.occupied();
          if (position == null || taken.contains(position)) position = card.firstEmpty();
          if (position == null) return Result.error(400, "This card is full.");
          item.position = position;
          item.status = "approved";
        } else if ("reject".equals(action) || "unplace".equals(action)) {
          item.position = null;
          item.status = "rejected";
          item.isCompleted = false;
        } else if ("complete".equals(action) || "uncomplete".equals(action)) {
          if (!Core.completionOpen(System.currentTimeMillis())) return Result.error(400, "Marking predictions complete opens on January 1, 2027.");
          if (!"approved".equals(item.status) || item.position == null) return Result.error(400, "Only squares on the card can be marked.");
          item.isCompleted = "complete".equals(action);
        } else return Result.error(400, "Unknown action.");
        store.save(db);
        return Result.card(card, token);
      });
      if (result.error != null) fail(response, result.status, result.error);
      else send(response, 0, view(result.card, true), 200, ownerCookie(slug, result.token));
      return;
    }
    fail(response, 404, "Not found.");
  }

  private void create(HttpServletRequest request, HttpServletResponse response) throws Exception {
    JsonNode body = readBody(request);
    String nickname = clean(body.get("nickname"), 24);
    if (nickname.isEmpty()) {
      fail(response, 400, "Add a nickname first.");
      return;
    }
    String theme = body.has("theme") && body.get("theme").isTextual() ? body.get("theme").asText() : "";
    if (!Core.THEMES.contains(theme)) {
      fail(response, 400, "Pick a theme.");
      return;
    }
    String title = clean(body.get("title"), 60);
    if (title.isEmpty()) title = Core.defaultTitle(nickname);
    String token = token();
    String id = slug();
    List<Store.Prediction> predictions = new ArrayList<>();
    Set<Integer> used = new java.util.HashSet<>();
    JsonNode cells = body.get("cells");
    if (cells != null && cells.isArray()) {
      for (JsonNode cell : cells) {
        if (cell == null || !cell.isObject()) continue;
        Integer position = jsIndex(cell.get("position"), !cell.has("position"));
        String content = clean(cell.get("content"), 80);
        if (position == null || position < 0 || position > 24 || position == 12) continue;
        if (content.length() < 2 || used.contains(position)) continue;
        used.add(position);
        predictions.add(prediction(content, nickname, "approved", position, position));
      }
    }
    String savedTitle = title;
    store.mutate(() -> {
      Store.Db db = store.load();
      Store.Card card = new Store.Card();
      card.slug = id;
      card.nickname = nickname;
      card.title = savedTitle;
      card.theme = theme;
      card.mode = "friends";
      card.referrerCardId = clean(body.get("referrerCardId"), 40);
      card.ownerHash = Store.hashToken(token);
      card.predictions = predictions;
      card.reports = new ArrayList<>();
      card.createdAt = System.currentTimeMillis();
      db.cards.put(id, card);
      store.save(db);
      return null;
    });
    Map<String, Object> data = new LinkedHashMap<>();
    data.put("slug", id);
    data.put("ownerToken", token);
    data.put("recoveryPath", "/manage/" + id + "#k=" + encodeURIComponent(token));
    send(response, 0, data, 200, null);
  }

  private Map<String, Object> view(Store.Card card, boolean manage) {
    List<Map<String, Object>> cells = Core.shapeCells(card.placed());
    int filled = Core.filledCount(cells);
    Map<String, Object> base = new LinkedHashMap<>();
    base.put("nickname", card.nickname);
    base.put("title", card.title);
    base.put("theme", card.theme);
    base.put("cells", cells);
    base.put("filled", filled);
    base.put("empty", 24 - filled);
    if (!manage) return base;
    base.put("completionOpen", Core.completionOpen(System.currentTimeMillis()));
    base.put("recoveryHint", "This link is the only way back to your card. We cannot reset it.");
    List<Map<String, Object>> incoming = new ArrayList<>();
    for (Store.Prediction item : card.predictions) {
      if (!"pending".equals(item.status)) continue;
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("id", item.id);
      row.put("content", item.content);
      row.put("contributorName", item.contributorName);
      row.put("moderationStatus", "pending");
      incoming.add(row);
    }
    base.put("incoming", incoming);
    return base;
  }

  private boolean limited(String ip, String slug) {
    String key = ip + "|" + slug;
    long now = System.currentTimeMillis();
    Hit row = hits.get(key);
    if (row == null || row.reset < now) {
      hits.put(key, new Hit(1, now + 60L * 60L * 1000L));
      return false;
    }
    row.count += 1;
    return row.count > 30;
  }

  private static String clientIp(HttpServletRequest request) {
    String forwarded = request.getHeader("x-forwarded-for");
    if (forwarded == null) return "local";
    String hop = forwarded.split(",", 2)[0].trim();
    return hop.isEmpty() ? "local" : hop;
  }

  private static Store.Prediction prediction(String content, String name, String status, Integer position, Integer requested) {
    Store.Prediction item = new Store.Prediction();
    byte[] bytes = new byte[6];
    RANDOM.nextBytes(bytes);
    item.id = HexFormat.of().formatHex(bytes);
    item.content = content;
    item.contributorName = name;
    item.status = status;
    item.position = position;
    item.requestedPosition = requested;
    item.isCompleted = false;
    item.createdAt = System.currentTimeMillis();
    return item;
  }

  private static String slug() {
    byte[] bytes = new byte[8];
    RANDOM.nextBytes(bytes);
    StringBuilder out = new StringBuilder(8);
    for (byte value : bytes) out.append(ALPHABET.charAt(Byte.toUnsignedInt(value) % ALPHABET.length()));
    return out.toString();
  }

  private static String token() {
    byte[] bytes = new byte[24];
    RANDOM.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  private static String ownerCookie(String slug, String token) {
    return "bk_" + slug + "=" + encodeURIComponent(token) + "; HttpOnly; Path=/; SameSite=Lax; Max-Age=31536000";
  }

  private static List<String> segments(HttpServletRequest request) {
    String uri = request.getRequestURI();
    String[] bits = uri.split("/");
    List<String> all = new ArrayList<>();
    for (String bit : bits) {
      if (bit.isEmpty()) continue;
      all.add(decode(bit));
    }
    if (all.size() >= 2 && "api".equals(all.get(0)) && "bingo".equals(all.get(1))) return all.subList(2, all.size());
    return all;
  }

  private static JsonNode readBody(HttpServletRequest request) throws IOException {
    byte[] data = request.getInputStream().readNBytes(BODY_LIMIT + 1);
    if (data.length > BODY_LIMIT) throw new HttpError(413, "Body too large");
    if (data.length == 0) return Store.JSON.createObjectNode();
    try {
      JsonNode node = Store.JSON.readTree(data);
      if (node == null || !node.isObject()) throw new HttpError(400, "Invalid JSON");
      return node;
    } catch (JsonProcessingException error) {
      throw new HttpError(400, "Invalid JSON");
    }
  }

  private static Map<String, String> cookies(HttpServletRequest request) {
    Map<String, String> out = new LinkedHashMap<>();
    String header = request.getHeader("cookie");
    if (header == null) return out;
    for (String part : header.split(";")) {
      int i = part.indexOf('=');
      if (i < 0) continue;
      String key = part.substring(0, i).trim();
      String value = part.substring(i + 1).trim();
      try {
        out.put(key, URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8));
      } catch (IllegalArgumentException error) {
        out.put(key, value);
      }
    }
    return out;
  }

  private static String clean(JsonNode value, int max) {
    String text = value == null || value.isNull() ? "" : value.isTextual() ? value.asText() : value.asText("");
    if (!valueNull(value) && value != null && !value.isTextual() && !value.isNull()) text = value.asText("");
    text = stringOf(value);
    StringBuilder kept = new StringBuilder(text.length());
    for (int i = 0; i < text.length(); i++) {
      char ch = text.charAt(i);
      if (ch >= 0x20 && ch != 0x7f) kept.append(ch);
    }
    String trimmed = kept.toString().trim();
    return trimmed.length() <= max ? trimmed : trimmed.substring(0, max);
  }

  private static String stringOf(JsonNode value) {
    if (value == null || value.isNull() || value.isMissingNode()) return "";
    if (value.isTextual()) return value.asText();
    if (value.isNumber()) return value.asText();
    if (value.isBoolean()) return value.asBoolean() ? "true" : "false";
    return "";
  }

  private static boolean valueNull(JsonNode value) {
    return value == null || value.isNull() || value.isMissingNode();
  }

  private static String text(JsonNode value) {
    if (!truthy(value)) return "";
    return stringOf(value);
  }

  private static String tokenOf(JsonNode bodyToken, String cookie) {
    String token = text(bodyToken);
    if (!token.isEmpty()) return token;
    return cookie == null ? "" : cookie;
  }

  private static boolean truthy(JsonNode value) {
    if (value == null || value.isNull() || value.isMissingNode()) return false;
    if (value.isBoolean()) return value.asBoolean();
    if (value.isNumber()) {
      double number = value.asDouble();
      return number != 0d && !Double.isNaN(number);
    }
    if (value.isTextual()) return !value.asText().isEmpty();
    return true;
  }

  private static Integer jsIndex(JsonNode value, boolean missing) {
    if (missing || value == null || value.isMissingNode()) return null;
    double number;
    if (value.isNull()) number = 0d;
    else if (value.isBoolean()) number = value.asBoolean() ? 1d : 0d;
    else if (value.isNumber()) number = value.asDouble();
    else if (value.isTextual()) {
      String raw = value.asText().trim();
      if (raw.isEmpty()) number = 0d;
      else {
        try {
          number = Double.parseDouble(raw);
        } catch (NumberFormatException error) {
          return null;
        }
      }
    } else return null;
    if (Double.isNaN(number) || Double.isInfinite(number) || number != Math.rint(number)) return null;
    if (number < Integer.MIN_VALUE || number > Integer.MAX_VALUE) return null;
    return (int) number;
  }

  private static String encodeURIComponent(String value) {
    return URLEncoder.encode(value, StandardCharsets.UTF_8)
        .replace("+", "%20")
        .replace("%21", "!")
        .replace("%27", "'")
        .replace("%28", "(")
        .replace("%29", ")")
        .replace("%7E", "~");
  }

  private static String decode(String value) {
    try {
      return URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8);
    } catch (IllegalArgumentException error) {
      return value;
    }
  }

  private static void send(HttpServletResponse response, int code, Object data, int status, String cookie) throws IOException {
    Map<String, Object> body = new LinkedHashMap<>();
    if (code == 0) {
      body.put("code", 0);
      body.put("data", data);
    } else {
      body.put("code", code);
      body.put("message", data);
    }
    response.setStatus(status);
    response.setCharacterEncoding("UTF-8");
    response.setContentType("application/json; charset=utf-8");
    response.setHeader("Cache-Control", "no-store");
    if (cookie != null) response.setHeader("Set-Cookie", cookie);
    response.getWriter().write(Store.JSON.writeValueAsString(body));
  }

  private static void fail(HttpServletResponse response, int status, String message) throws IOException {
    send(response, status == 401 ? 401 : -1, message, status, null);
  }

  private static final class Hit {
    int count;
    final long reset;

    Hit(int count, long reset) {
      this.count = count;
      this.reset = reset;
    }
  }

  private static final class Result {
    final String error;
    final int status;
    final Store.Card card;
    final String token;

    private Result(String error, int status, Store.Card card, String token) {
      this.error = error;
      this.status = status;
      this.card = card;
      this.token = token;
    }

    static Result error(int status, String message) {
      return new Result(message, status, null, null);
    }

    static Result ok() {
      return new Result(null, 200, null, null);
    }

    static Result card(Store.Card card, String token) {
      return new Result(null, 200, card, token);
    }
  }

  private static final class HttpError extends RuntimeException {
    final int status;

    HttpError(int status, String message) {
      super(message);
      this.status = status;
    }
  }
}
