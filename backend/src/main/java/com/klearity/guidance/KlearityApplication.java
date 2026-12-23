package com.klearity.guidance;

import io.github.cdimascio.dotenv.Dotenv;
import io.github.cdimascio.dotenv.DotenvEntry;
import io.github.cdimascio.dotenv.DotenvException;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

import java.nio.file.Path;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@SpringBootApplication
@ConfigurationPropertiesScan
public class KlearityApplication {

    public static void main(String[] args) {
        loadDotEnv();
        normalizeDatabaseUrl();
        SpringApplication.run(KlearityApplication.class, args);
    }

    /**
     * Prisma commonly provides postgres:// URLs, while the PostgreSQL JDBC driver
     * requires jdbc:postgresql://. Accept both formats so a copied Prisma URL does
     * not prevent the application from booting on Render.
     */
    private static void normalizeDatabaseUrl() {
        String configured = firstValue(System.getProperty("DB_URL"), System.getenv("DB_URL"));
        if (configured == null || configured.isBlank()
                || configured.startsWith("jdbc:postgresql://")) {
            return;
        }

        if (!configured.startsWith("postgres://") && !configured.startsWith("postgresql://")) {
            return;
        }

        try {
            URI uri = URI.create(configured);
            StringBuilder jdbc = new StringBuilder("jdbc:postgresql://").append(uri.getHost());
            if (uri.getPort() > 0) {
                jdbc.append(':').append(uri.getPort());
            }
            jdbc.append(uri.getRawPath() == null || uri.getRawPath().isBlank() ? "/postgres" : uri.getRawPath());
            if (uri.getRawQuery() != null && !uri.getRawQuery().isBlank()) {
                jdbc.append('?').append(uri.getRawQuery());
            }
            System.setProperty("DB_URL", jdbc.toString());

            String userInfo = uri.getRawUserInfo();
            if (userInfo != null && !userInfo.isBlank()) {
                String[] credentials = userInfo.split(":", 2);
                if (credentials.length > 0 && isBlank(System.getProperty("DB_USERNAME"), System.getenv("DB_USERNAME"))) {
                    System.setProperty("DB_USERNAME", decode(credentials[0]));
                }
                if (credentials.length > 1 && isBlank(System.getProperty("DB_PASSWORD"), System.getenv("DB_PASSWORD"))) {
                    System.setProperty("DB_PASSWORD", decode(credentials[1]));
                }
            }
            System.out.println("Normalized Prisma database URL for PostgreSQL JDBC");
        } catch (IllegalArgumentException exception) {
            throw new IllegalStateException("DB_URL is not a valid PostgreSQL connection URL", exception);
        }
    }

    private static String firstValue(String first, String second) {
        return first != null && !first.isBlank() ? first : second;
    }

    private static boolean isBlank(String first, String second) {
        String value = firstValue(first, second);
        return value == null || value.isBlank();
    }

    private static String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    /**
     * Lets you keep secrets in a .env file next to the project instead of exporting them in
     * every terminal. Real environment variables always win, so hosting platforms that inject
     * env vars are unaffected. A missing .env is not an error.
     *
     * Both backend\.env and a .env in the parent folder are picked up, so the file can live
     * wherever it is most convenient. The first one found wins.
     *
     * Values are pushed in as system properties because Spring resolves ${...} placeholders
     * against the whole Environment, which includes system properties.
     */
    private static void loadDotEnv() {
        String workingDir = System.getProperty("user.dir");
        Path parent = Path.of(workingDir).toAbsolutePath().getParent();

        List<Path> candidates = new ArrayList<>();
        candidates.add(Path.of(workingDir));
        if (parent != null) {
            candidates.add(parent);
        }

        for (Path directory : candidates) {
            try {
                Dotenv dotenv = Dotenv.configure()
                        .directory(directory.toString())
                        .ignoreIfMissing()
                        .ignoreIfMalformed()
                        .load();

                for (DotenvEntry entry : dotenv.entries()) {
                    String key = entry.getKey();
                    if (System.getenv(key) == null && System.getProperty(key) == null) {
                        System.setProperty(key, entry.getValue());
                    }
                }
                System.out.println("Loaded .env from " + directory.toAbsolutePath());
                return;
            } catch (DotenvException e) {
                // No .env in this directory, try the next candidate.
            }
        }

        System.out.println("No .env file found. Using real environment variables only.");
    }
}
