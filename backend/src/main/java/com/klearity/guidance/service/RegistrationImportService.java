package com.klearity.guidance.service;

import com.klearity.guidance.domain.Gender;
import com.klearity.guidance.domain.Role;
import com.klearity.guidance.domain.User;
import com.klearity.guidance.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.*;

@Service
@RequiredArgsConstructor
public class RegistrationImportService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public Map<String, Object> importWorkbook(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please choose an Excel file.");
        }
        String filename = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (!filename.endsWith(".xlsx") && !filename.endsWith(".xls")) {
            throw new IllegalArgumentException("Only .xlsx and .xls files are supported.");
        }

        List<Map<String, Object>> invalid = new ArrayList<>();
        List<Map<String, Object>> skipped = new ArrayList<>();
        int imported = 0;
        Set<String> seenEmails = new HashSet<>();
        DataFormatter formatter = new DataFormatter();

        try (Workbook workbook = WorkbookFactory.create(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            Row headerRow = sheet.getRow(sheet.getFirstRowNum());
            if (headerRow == null) throw new IllegalArgumentException("The workbook has no header row.");

            Map<String, Integer> columns = headers(headerRow, formatter);
            requireColumn(columns, "email");
            requireColumn(columns, "full_name");

            for (int rowIndex = headerRow.getRowNum() + 1; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
                Row row = sheet.getRow(rowIndex);
                if (row == null || isBlank(row, formatter)) continue;
                int displayRow = rowIndex + 1;
                String email = value(row, columns, "email", formatter).trim().toLowerCase(Locale.ROOT);
                String fullName = value(row, columns, "full_name", formatter).trim();

                if (email.isBlank() || fullName.isBlank()) {
                    invalid.add(result(displayRow, "Missing required email or full_name."));
                    continue;
                }
                if (!email.contains("@") || email.length() > 190) {
                    invalid.add(result(displayRow, "Invalid email address."));
                    continue;
                }
                if (!seenEmails.add(email) || userRepository.existsByEmailIgnoreCase(email)) {
                    skipped.add(result(displayRow, "Duplicate email skipped: " + email));
                    continue;
                }

                String contact = value(row, columns, "contact_number", formatter).trim();
                if (contact.isBlank()) contact = "imported-" + UUID.randomUUID();
                User user = User.builder()
                        .fullName(fullName)
                        .firstName(firstName(value(row, columns, "first_name", formatter), fullName))
                        .contactNumber(contact)
                        .email(email)
                        .passwordHash(passwordEncoder.encode(UUID.randomUUID().toString()))
                        .gender(enumValue(value(row, columns, "gender", formatter), Gender.class, Gender.PREFER_NOT_TO_SAY))
                        .role(enumValue(value(row, columns, "role", formatter), Role.class, Role.STUDENT))
                        .emailVerified(boolValue(value(row, columns, "email_verified", formatter), false))
                        .onboardingCompleted(boolValue(value(row, columns, "onboarding_completed", formatter), false))
                        .mustChangePassword(true)
                        .enabled(boolValue(value(row, columns, "enabled", formatter), true))
                        .publicAccount(boolValue(value(row, columns, "public_account", formatter), true))
                        .badgeKey(blankToNull(value(row, columns, "badge_key", formatter)))
                        .build();
                userRepository.save(user);
                imported++;
            }
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read the Excel workbook.", e);
        } catch (RuntimeException e) {
            if (e instanceof IllegalArgumentException) throw e;
            throw new IllegalArgumentException("Could not import the workbook: " + e.getMessage(), e);
        }

        return Map.of("imported", imported, "skipped", skipped.size(), "invalid", invalid.size(),
                "skippedRows", skipped, "invalidRows", invalid);
    }

    private static Map<String, Integer> headers(Row row, DataFormatter formatter) {
        Map<String, Integer> result = new HashMap<>();
        row.forEach(cell -> result.put(normalize(formatter.formatCellValue(cell)), cell.getColumnIndex()));
        return result;
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT).replace(' ', '_');
    }

    private static void requireColumn(Map<String, Integer> columns, String name) {
        if (!columns.containsKey(name)) throw new IllegalArgumentException("Missing required column: " + name);
    }

    private static String value(Row row, Map<String, Integer> columns, String name, DataFormatter formatter) {
        Integer index = columns.get(name);
        return index == null || row.getCell(index) == null ? "" : formatter.formatCellValue(row.getCell(index));
    }

    private static boolean isBlank(Row row, DataFormatter formatter) {
        if (row.getFirstCellNum() < 0) return true;
        for (int i = row.getFirstCellNum(); i < row.getLastCellNum(); i++) {
            if (!formatter.formatCellValue(row.getCell(i)).isBlank()) return false;
        }
        return true;
    }

    private static Map<String, Object> result(int row, String reason) {
        return Map.of("row", row, "reason", reason);
    }

    private static String firstName(String supplied, String fullName) {
        String value = supplied == null ? "" : supplied.trim();
        if (!value.isBlank()) return value;
        return fullName.trim().split("\\s+", 2)[0];
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static boolean boolValue(String value, boolean fallback) {
        if (value == null || value.isBlank()) return fallback;
        return Set.of("true", "yes", "1", "y", "on").contains(value.trim().toLowerCase(Locale.ROOT));
    }

    private static <T extends Enum<T>> T enumValue(String value, Class<T> type, T fallback) {
        if (value == null || value.isBlank()) return fallback;
        try { return Enum.valueOf(type, value.trim().toUpperCase(Locale.ROOT).replace(' ', '_')); }
        catch (IllegalArgumentException ignored) { return fallback; }
    }
}
