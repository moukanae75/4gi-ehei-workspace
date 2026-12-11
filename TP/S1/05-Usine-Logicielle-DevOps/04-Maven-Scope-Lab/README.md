# TP Maven — Portées des dépendances (`Scopes`) et JAR exécutable (`Maven Shade`)

> **المصدر الأصلي:** [`TP_MAVEN_SCOPE.pdf`](../../../../4GI-ehei/S1/Usine%20logicielle(Outils%20Devops)/TP/TP_MAVEN_SCOPE.pdf)  
> **المشروع الجاهز للتجربة:** [`scope-lab/`](./scope-lab/) (`ma.ehei:scope-lab:1.0-SNAPSHOT`, Java 17)

---

## 1) تبرير اختيار `<scope>` لكل مكتبة

| المكتبة (`GAV`) | الـ `<scope>` الصحيح | لماذا؟ (التبرير الامتحاني) |
| :--- | :---: | :--- |
| `commons-codec:commons-codec:1.17.1` | **`compile`** | مطلوبة في **الترجمة (`src/main/java`)** لأننا نستورد `DigestUtils.sha256Hex` مباشرة، ومطلوبة أيضاً في **التشغيل (`runtime`)** وفي **الاختبارات (`test`)**. |
| `com.h2database:h2:2.3.232` | **`runtime`** | **غير مطلوبة للترجمة** لأن الكود يستخدم واجهات JDK القياسية فقط (`java.sql.DriverManager` و`Connection`)، لكنها مطلوبة عند **التشغيل** لكي يكتشف `DriverManager` مشغّل H2 عبر `META-INF/services/java.sql.Driver` (آلية SPI). |
| `org.junit.jupiter:junit-jupiter:5.11.4` | **`test`** | مطلوبة فقط لترجمة وتشغيل الاختبارات في `src/test/java`، ولا تُدرج في `src/main/java` ولا تُحزم أبداً داخل الـ JAR النهائي. |

---

## 2) أوامر التشغيل السريع داخل `scope-lab`

```powershell
cd scope-lab
mvn clean test
mvn compile exec:java "-Dexec.mainClass=ma.ehei.Application"
mvn clean package
java -jar target/scope-lab-1.0-SNAPSHOT-all.jar
```

النتيجة المتوقعة:
```text
ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad
Connexion OK
```

---

## 3) التجارب الثلاث (`Expérimentations A, B, C`) — التوقع والتبرير بالـ Classpath

### التجربة A: إضافة `System.out.println(org.h2.Driver.class.getName());` في `Application.main` ثم `mvn clean compile`
- **النتيجة:** ❌ **فشل الترجمة (`COMPILATION ERROR: package org.h2 does not exist`)**.
- **لماذا؟** لأن `h2` له `<scope>runtime</scope>`، وبالتالي لا يضعه Maven في الـ **Compile Classpath** الخاص بـ `src/main/java`. عند استدعاء `org.h2.Driver` مباشرة يضطر المترجم `javac` إلى حل هذا النوع أثناء الترجمة فيفشل. أما الكود الأصلي فكان يترجم بنجاح لأنه يعتمد فقط على `java.sql.DriverManager` الموجود أصلاً في الـ JDK.

### التجربة B: نقل `EmpreinteServiceTest.java` إلى `src/main/java/ma/ehei/` ثم `mvn clean compile`
- **النتيجة:** ❌ **فشل الترجمة (`package org.junit.jupiter.api does not exist`)**.
- **لماذا؟** بعد النقل أصبح الملف جزءاً من الكود الرئيسي، فيستخدم Maven الـ **Main Compile Classpath** (الذي يحتوي فقط على `compile` و`provided` ولا يحتوي على `test`). وبما أن JUnit له `<scope>test</scope>`، تفشل جميع `import org.junit...`.

### التجربة C: تغيير `h2` إلى `<scope>test</scope>` ثم تشغيل `mvn clean test` ثم `mvn compile exec:java`
- **الاختبار (`mvn clean test`):** ✅ **ينجح الاختبار**! لأن `EmpreinteServiceTest` يختبر `EmpreinteService.calculer("abc")` فقط (لا يفتح اتصال H2)، وحتى لو فتحه فـ H2 موجود في **Test Classpath**.
- **التشغيل (`exec:java`):** يطبع أولاً بصمة SHA-256 (`ba7816bf...`) ثم ❌ **يفشل بـ `java.sql.SQLException: No suitable driver found for jdbc:h2:mem:clients`**.
- **لماذا؟** لأن `exec:java` يستخدم **Runtime Classpath** (`compile` + `runtime` فقط) ولا يتضمن مكتبات `<scope>test</scope>`، فيختفي مشغّل H2 عند التشغيل!

---

## 4) مقارنة الـ JAR القياسي (`scope-lab-1.0-SNAPSHOT.jar`) مع الـ Fat JAR (`scope-lab-1.0-SNAPSHOT-all.jar`)

1. **الـ JAR القياسي (`mvn clean package`):**
   - يحتوي **فقط** على كلاسات مشروعك (`ma/ehei/Application.class` و`ma/ehei/EmpreinteService.class`).
   - ❌ **لا يحتوي** على `org/h2/Driver.class` ولا على `org/apache/commons/codec/digest/DigestUtils.class`.
   - **كيف نجح `exec:java` إذن؟** لأن `exec:java` يبني الـ Classpath ديناميكياً من مستودعك المحلي `~/.m2/repository` ويضيف إليه جميع مكتبات `compile` و`runtime`.
2. **الـ Fat JAR (`maven-shade-plugin` -> `scope-lab-1.0-SNAPSHOT-all.jar`):**
   - ✅ يحتوي على كلاسات `org/h2/Driver.class` و`org/apache/commons/codec/digest/DigestUtils.class` **مفكوكة (unpacked `.class` files)** مدمجة مباشرة داخل نفس الأرشيف.
   - ❌ **لا يحتوي** على `org/junit/jupiter/api/Test.class` لأن JUnit له `<scope>test</scope>` ولا يُضمّن في حزمة الإنتاج أبداً.
   - **لماذا يكفي `java -jar target/scope-lab-1.0-SNAPSHOT-all.jar`؟**
     - لأن `ManifestResourceTransformer` كتب `Main-Class: ma.ehei.Application` داخل `META-INF/MANIFEST.MF`.
     - ولأن `ServicesResourceTransformer` دمج ملف `META-INF/services/java.sql.Driver`، مما مكّن `DriverManager` من اكتشاف H2 وطباعة `Connexion OK`.
