package bingo;

import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Map;

final class StaticServlet extends HttpServlet {
  private static final Map<String, String> TYPES = Map.ofEntries(
      Map.entry("html", "text/html; charset=utf-8"),
      Map.entry("css", "text/css; charset=utf-8"),
      Map.entry("js", "text/javascript; charset=utf-8"),
      Map.entry("mjs", "text/javascript; charset=utf-8"),
      Map.entry("json", "application/json; charset=utf-8"),
      Map.entry("svg", "image/svg+xml"),
      Map.entry("woff2", "font/woff2"),
      Map.entry("png", "image/png"),
      Map.entry("jpg", "image/jpeg"),
      Map.entry("jpeg", "image/jpeg"),
      Map.entry("webp", "image/webp"),
      Map.entry("ico", "image/x-icon"),
      Map.entry("txt", "text/plain; charset=utf-8"),
      Map.entry("xml", "application/xml"),
      Map.entry("map", "application/json; charset=utf-8"),
      Map.entry("webmanifest", "application/manifest+json")
  );

  private final Path root;

  StaticServlet(Path root) {
    this.root = root.toAbsolutePath().normalize();
  }

  @Override
  protected void service(HttpServletRequest request, HttpServletResponse response) throws IOException {
    String method = request.getMethod();
    if (!"GET".equals(method) && !"HEAD".equals(method)) {
      response.sendError(405);
      return;
    }
    String uri = request.getRequestURI();
    if (uri.startsWith("/api/")) {
      response.sendError(404);
      return;
    }
    String raw = uri;
    int query = raw.indexOf('?');
    if (query >= 0) raw = raw.substring(0, query);
    if (raw.contains("\0")) {
      response.sendError(400);
      return;
    }
    String relative = raw.startsWith("/") ? raw.substring(1) : raw;
    String last = relative;
    int slash = last.lastIndexOf('/');
    if (slash >= 0) last = last.substring(slash + 1);
    boolean fileRequest = last.indexOf('.') >= 0;
    Path target = fileRequest ? root.resolve(relative).normalize() : root.resolve("index.html").normalize();
    if (!target.startsWith(root)) {
      response.sendError(403);
      return;
    }
    if (!Files.isRegularFile(target)) {
      response.sendError(404);
      return;
    }
    String name = target.getFileName().toString();
    int dot = name.lastIndexOf('.');
    String ext = dot >= 0 ? name.substring(dot + 1).toLowerCase(Locale.ROOT) : "";
    response.setStatus(200);
    response.setContentType(TYPES.getOrDefault(ext, "application/octet-stream"));
    response.setContentLengthLong(Files.size(target));
    if ("HEAD".equals(method)) return;
    try (OutputStream out = response.getOutputStream()) {
      Files.copy(target, out);
    }
  }
}
