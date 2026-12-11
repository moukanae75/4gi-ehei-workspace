package com.ehei.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

record StudentDTO(
    @NotNull @Size(min = 2, max = 50) String nom,
    @Email @NotNull String email,
    @Min(16) @Max(99) int age
) {}

@RestController
@RequestMapping("/api/v1/students")
public class StudentController_Starter {

    // TODO 1 : Injecter StudentService par constructeur (pas d'opérateur 'new')

    @GetMapping
    public ResponseEntity<List<Object>> getAll() {
        // TODO 2 : Retourner 200 OK avec la liste des étudiants
        return ResponseEntity.ok(List.of());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Object> getById(@PathVariable Long id) {
        // TODO 3 : Retourner 200 OK si trouvé, sinon 404 NotFound
        return ResponseEntity.notFound().build();
    }

    @PostMapping
    public ResponseEntity<Object> create(@Valid @RequestBody StudentDTO dto) {
        // TODO 4 : Sauvegarder l'étudiant et retourner HttpStatus.CREATED (201)
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }
}

// TODO 5 : Créer une classe @RestControllerAdvice pour capturer les exceptions globalement
