import org.jasypt.encryption.pbe.StandardPBEStringEncryptor;
import org.jasypt.iv.RandomIvGenerator;
import org.jasypt.salt.RandomSaltGenerator;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;

public class JasyptVerify {
    public static void main(String[] args) throws Exception {
        String mode = args[0];
        String password = args[1];
        String inputFile = args[2];
        String outputFile = args[3];

        String value = new String(Files.readAllBytes(Paths.get(inputFile)), StandardCharsets.UTF_8)
                .replace("\r", "").replace("\n", "");

        StandardPBEStringEncryptor encryptor = new StandardPBEStringEncryptor();
        encryptor.setSaltGenerator(new RandomSaltGenerator());
        encryptor.setIvGenerator(new RandomIvGenerator());
        encryptor.setStringOutputType("base64");
        encryptor.setAlgorithm("PBEWithHmacSHA256AndAES_128");
        encryptor.setPassword(password);

        String result;
        if ("encrypt".equals(mode)) {
            result = "ENC(" + encryptor.encrypt(value) + ")";
        } else if ("decrypt".equals(mode)) {
            String text = value.trim();
            if (text.startsWith("ENC(") && text.endsWith(")")) {
                text = text.substring(4, text.length() - 1);
            }
            result = encryptor.decrypt(text);
        } else {
            throw new IllegalArgumentException("mode must be encrypt or decrypt");
        }

        Files.write(Paths.get(outputFile), result.getBytes(StandardCharsets.UTF_8));
    }
}
