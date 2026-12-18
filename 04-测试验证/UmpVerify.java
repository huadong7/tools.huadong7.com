import rsaEncrypt.AesUtil;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;

public class UmpVerify {
    public static void main(String[] args) throws Exception {
        String mode = args[0];
        if ("encrypt".equals(mode)) {
            String plain = new String(Files.readAllBytes(Paths.get(args[1])), StandardCharsets.UTF_8);
            String cipher = AesUtil.aesEncrypt(plain);
            Files.write(Paths.get(args[2]), cipher.getBytes(StandardCharsets.UTF_8));
        } else if ("decrypt".equals(mode)) {
            String cipher = new String(Files.readAllBytes(Paths.get(args[1])), StandardCharsets.UTF_8).trim();
            String plain = AesUtil.aesDecrypt(cipher);
            Files.write(Paths.get(args[2]), plain.getBytes(StandardCharsets.UTF_8));
        }
    }
}
