// TP ADO.NET Mode Connecté — 4GI EHEI (Pr. Mani)
// Référence : 4GI-ehei/S1/Programation.NET et ADO.NET/cours/7 - ITC - ASP Core - ADO.pptx
// Package requis dans un projet réel : dotnet add package Microsoft.Data.SqlClient

using System;
using System.Collections.Generic;
// using Microsoft.Data.SqlClient;

public class Categorie
{
    public int Id { get; set; }
    public string Libelle { get; set; } = string.Empty;

    // TODO 1: Implémenter Add(string cs, string libelle) avec SqlConnection, SqlCommand
    // Utiliser un paramètre @lib et ExecuteNonQuery() dans un bloc `using`.
    public static int Add(string connectionString, string libelle)
    {
        // using var conn = new SqlConnection(connectionString);
        // conn.Open();
        // using var cmd = new SqlCommand("INSERT INTO Category(Libelle) VALUES(@lib)", conn);
        // cmd.Parameters.AddWithValue("@lib", libelle);
        // return cmd.ExecuteNonQuery();
        throw new NotImplementedException("TODO 1: Compléter Add avec ExecuteNonQuery()");
    }

    // TODO 2: Implémenter CountCategories(string cs) avec ExecuteScalar()
    public static int CountCategories(string connectionString)
    {
        throw new NotImplementedException("TODO 2: Compléter CountCategories avec ExecuteScalar()");
    }

    // TODO 3: Implémenter GetAll(string cs) avec ExecuteReader(), HasRows, Read() et IsDBNull(1)
    public static List<Categorie> GetAll(string connectionString)
    {
        throw new NotImplementedException("TODO 3: Compléter GetAll avec SqlDataReader");
    }
}
