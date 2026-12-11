// TP C# & LINQ — 4GI EHEI (Pr. Mani)
// Exécuter : dotnet build && dotnet run
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

public record Etudiant(int Id, string Nom, string Filiere, double Moyenne);

public static class Program
{
    public static void Main()
    {
        var etudiants = new List<Etudiant>
        {
            new(1, "Amina", "4GI", 16.5),
            new(2, "Youssef", "4GI", 11.0),
            new(3, "Salma", "4GI", 17.8),
            new(4, "Karim", "3GI", 14.2)
        };

        Console.WriteLine($"Total étudiants: {etudiants.Count}");

        // TODO 1 (LINQ): Filtrer les étudiants de la filière "4GI" avec Moyenne >= 14
        // et les trier par moyenne décroissante.
        // var top4GI = etudiants.Where(...).OrderByDescending(...).ToList();

        // TODO 2 (LINQ Agrégation): Calculer la moyenne générale de la filière "4GI".
        // double moy = ...;

        // TODO 3 (System.Text.Json - Cours State Management):
        // Sérialiser `etudiants` en chaîne JSON puis désérialiser dans une nouvelle liste.
        string json = JsonSerializer.Serialize(etudiants);
        Console.WriteLine("JSON preview: " + json.Substring(0, Math.Min(60, json.Length)) + "...");
    }
}
