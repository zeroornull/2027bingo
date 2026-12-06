package bingo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class Store {
  static final ObjectMapper JSON = new ObjectMapper()
      .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

  final Path file;
  private final Object lock = new Object();

  Store(Path file) {
    this.file = file;
  }

  Db load() {
    try {
      if (!Files.isRegularFile(file)) return new Db();
      Db db = JSON.readValue(file.toFile(), Db.class);
      if (db.cards == null) db.cards = new LinkedHashMap<>();
      for (Card card : db.cards.values()) card.normalize();
      return db;
    } catch (IOException error) {
      return new Db();
    }
  }

  void save(Db db) throws IOException {
    Path parent = file.getParent();
    if (parent != null) Files.createDirectories(parent);
    Path tmp = file.resolveSibling(file.getFileName().toString() + "." + ProcessHandle.current().pid() + ".tmp");
    JSON.writeValue(tmp.toFile(), db);
    try {
      Files.move(tmp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
    } catch (AtomicMoveNotSupportedException error) {
      Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING);
    }
  }

  <T> T mutate(Mutator<T> mutator) throws Exception {
    synchronized (lock) {
      return mutator.apply();
    }
  }

  interface Mutator<T> {
    T apply() throws Exception;
  }

  static String hashToken(String token) {
    try {
      byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(digest);
    } catch (NoSuchAlgorithmException error) {
      throw new IllegalStateException(error);
    }
  }

  static boolean tokenMatches(Card card, String token) {
    if (token == null || token.isEmpty() || card == null || card.ownerHash == null || card.ownerHash.isEmpty()) return false;
    byte[] a = hashToken(token).getBytes(java.nio.charset.StandardCharsets.UTF_8);
    byte[] b = card.ownerHash.getBytes(java.nio.charset.StandardCharsets.UTF_8);
    return a.length == b.length && MessageDigest.isEqual(a, b);
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  static final class Db {
    public Map<String, Card> cards = new LinkedHashMap<>();
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  static final class Report {
    public String reason = "";
    public long at;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  static final class Prediction {
    public String id;
    public String content;
    public String contributorName;
    public String status;
    public Integer position;
    public Integer requestedPosition;
    public boolean isCompleted;
    public long createdAt;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  static final class Card {
    public String slug;
    public String nickname;
    public String title;
    public String theme;
    public String mode;
    public String referrerCardId;
    public String ownerHash;
    public List<Prediction> predictions = new ArrayList<>();
    public List<Report> reports = new ArrayList<>();
    public long createdAt;

    void normalize() {
      if (predictions == null) predictions = new ArrayList<>();
      if (reports == null) reports = new ArrayList<>();
    }

    List<Prediction> placed() {
      List<Prediction> rows = new ArrayList<>();
      for (Prediction item : predictions) {
        if ("approved".equals(item.status) && item.position != null) rows.add(item);
      }
      return rows;
    }

    java.util.Set<Integer> occupied() {
      java.util.Set<Integer> taken = new java.util.HashSet<>();
      for (Prediction item : placed()) taken.add(item.position);
      return taken;
    }

    Integer firstEmpty() {
      java.util.Set<Integer> taken = occupied();
      for (int i = 0; i < 25; i++) if (i != 12 && !taken.contains(i)) return i;
      return null;
    }
  }
}
