package com.ehei.aspect;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.stereotype.Component;

@Aspect
@Component
public class LoggingAspect_Starter {

    // TODO 1 : Définir un Pointcut ciblant toutes les méthodes du package com.ehei.service
    @Around("execution(* com.ehei.service.*.*(..))")
    public Object auditExecution(ProceedingJoinPoint pjp) throws Throwable {
        long start = System.currentTimeMillis();

        // TODO 2 : Afficher le nom de la méthode appelée (pjp.getSignature().getName())
        // TODO 3 : Exécuter la méthode cible via pjp.proceed() dans un try/catch
        // TODO 4 : Calculer la durée et journaliser toute exception avant de la relancer

        Object result = pjp.proceed();
        long duration = System.currentTimeMillis() - start;
        System.out.println("[AOP] " + pjp.getSignature() + " terminée en " + duration + " ms");
        return result;
    }
}
