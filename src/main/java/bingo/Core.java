package bingo;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class Core {
  static final List<String> THEMES = List.of("cozy", "y2k", "midnight", "editorial");
  private static final String[] TONES = {"sand", "sage", "blush", "lilac"};
  private static final String[] GLYPHS = {"star", "heart", "sun", "diamond"};

  private Core() {}

  static boolean completionOpen(long now) {
    java.time.ZonedDateTime open = java.time.LocalDate.of(2027, 1, 1).atStartOfDay(java.time.ZoneId.systemDefault());
    return now >= open.toInstant().toEpochMilli();
  }

  static String defaultTitle(String nickname) {
    return nickname + "'s 2027 Bingo";
  }

  static String toneOf(int position, String text) {
    if (position == 12) return "free";
    if (text == null || text.trim().isEmpty()) return "empty";
    int n = position * 17;
    for (int i = 0; i < text.length(); i++) n = (n + text.charAt(i) * (i + 3)) % 997;
    return TONES[Math.floorMod(n, TONES.length)];
  }

  static String glyphOf(int position, String text) {
    int n = position * 11 + 5;
    String value = text == null ? "" : text;
    for (int i = 0; i < value.length(); i++) n = (n + value.charAt(i) * 13) % 773;
    return GLYPHS[Math.floorMod(n, GLYPHS.length)];
  }

  static List<Map<String, Object>> shapeCells(List<Store.Prediction> entries) {
    Map<Integer, Store.Prediction> map = new LinkedHashMap<>();
    for (Store.Prediction entry : entries) {
      if (entry.position != null) map.put(entry.position, entry);
    }
    List<Map<String, Object>> cells = new ArrayList<>(25);
    for (int position = 0; position < 25; position++) {
      Map<String, Object> cell = new LinkedHashMap<>();
      if (position == 12) {
        cell.put("id", null);
        cell.put("position", position);
        cell.put("content", "FREE SPACE");
        cell.put("contributorName", "");
        cell.put("isCompleted", true);
        cell.put("tone", "free");
        cell.put("glyph", "star");
        cell.put("isFree", true);
        cells.add(cell);
        continue;
      }
      Store.Prediction row = map.get(position);
      String content = row == null || row.content == null ? "" : row.content;
      cell.put("id", row == null ? null : row.id);
      cell.put("position", position);
      cell.put("content", content);
      cell.put("contributorName", row == null || row.contributorName == null ? "" : row.contributorName);
      cell.put("isCompleted", row != null && row.isCompleted);
      cell.put("tone", toneOf(position, content));
      cell.put("glyph", glyphOf(position, content));
      cell.put("isFree", false);
      cells.add(cell);
    }
    return cells;
  }

  static int filledCount(List<Map<String, Object>> cells) {
    int count = 0;
    for (Map<String, Object> cell : cells) {
      if (Boolean.TRUE.equals(cell.get("isFree"))) continue;
      Object content = cell.get("content");
      if (content instanceof String text && !text.isEmpty()) count++;
    }
    return count;
  }
}
