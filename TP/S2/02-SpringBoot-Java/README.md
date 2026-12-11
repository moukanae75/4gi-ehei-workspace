# 02 — Spring Framework & Spring Boot (IoC, AOP, Transactions & REST API)

> **المادة / Module** : `s2-springboot` — الأستاذ خالد حدوتي (Khalid HADDOUTI)  
> **المراجع الأصلية** : `4GI-ehei/S2/SpringBoot/cours/` (`00` إلى `08` + `REST_API_SpringBoot.pdf`)

---

## 🎯 أهداف التطبيق / Objectifs Pratiques
1. تحقيق **Couplage Faible** عبر الواجهات، وحقن التبعيات بـ `@Autowired` و`@Qualifier` ودورة الحياة `@PostConstruct` / `@PreDestroy`.
2. تطبيق البرمجة الموجهة بالجانب **Spring AOP** (`@Aspect`, `@Around`, Pointcuts).
3. التعامل الآمن مع قواعد البيانات عبر `JdbcTemplate` والمعاملات التصريحية `@Transactional(rollbackFor = ...)`.
4. بناء **REST API** احترافية بـ `@RestController`, `ResponseEntity`, `@Valid`, و`@RestControllerAdvice`.

---

## 📂 محتوى المجلد / Contenu
- `01-Spring-Core-AOP/LoggingAspect_Starter.java` : تمرين AOP لقياس الأداء والالتقاط الموحد للأخطاء.
- `02-SpringBoot-REST-API/StudentController_Starter.java` : قالب CRUD RESTful + Validation DTO + `@RestControllerAdvice`.

## ✅ قائمة التحقق / Checklist
- [ ] تجنب `new` المباشر للتبعيات واعتماد الحقن عبر المنشئ (Constructor Injection)
- [ ] تحديد `base-package` دقيق في `@ComponentScan`
- [ ] استيعاب أن `@Transactional` لا تتراجع عن Checked Exception بدون `rollbackFor`
- [ ] التحقق من دلالات HTTP (`200`, `201`, `204`, `404`) وIdempotence
