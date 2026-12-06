package bingo;

import java.nio.file.Path;
import org.apache.catalina.Context;
import org.apache.catalina.connector.Connector;
import org.apache.catalina.startup.Tomcat;

public final class Main {
  public static void main(String[] args) throws Exception {
    int port = 2027;
    String portEnv = System.getenv("PORT");
    if (portEnv != null && !portEnv.isBlank()) port = Integer.parseInt(portEnv.trim());
    Path data = Path.of(env("BINGO_DATA", Path.of("data", "cards.json").toString()));
    Path stat = Path.of(env("BINGO_STATIC", "dist"));
    Path base = Path.of(System.getProperty("java.io.tmpdir"), "2027-bingo");

    Tomcat tomcat = new Tomcat();
    tomcat.setBaseDir(base.toString());
    Connector connector = new Connector();
    connector.setPort(port);
    connector.setProperty("address", "0.0.0.0");
    tomcat.setConnector(connector);
    Context context = tomcat.addContext("", base.toString());
    context.setParentClassLoader(Main.class.getClassLoader());
    Tomcat.addServlet(context, "bingo", new BingoServlet(new Store(data)));
    context.addServletMappingDecoded("/api/bingo/*", "bingo");
    Tomcat.addServlet(context, "static", new StaticServlet(stat));
    context.addServletMappingDecoded("/", "static");
    tomcat.start();
    System.out.println("2027 Bingo http://0.0.0.0:" + port);
    tomcat.getServer().await();
  }

  private static String env(String key, String fallback) {
    String value = System.getenv(key);
    return value == null || value.isBlank() ? fallback : value;
  }
}
