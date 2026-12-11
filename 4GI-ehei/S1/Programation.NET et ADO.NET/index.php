<?php
$con = new PDO("mysql:host=localhost;dbname=eleve1;User ID=root;Password=");

$req = "select * from produit";

$resultat = $con->query($req);

$data = $resultat->fetchAll($req);

$data = array_slice($data, 0, 10);

echo "<table border='1'>";
echo "<tr>";
echo "<th>libelle</th>";
echo "<th>prix</th>";
echo "<th>remise</th>";
echo "</tr>";

foreach ($data as $ligne) {
    echo "<tr>";
    echo "<td>" . $ligne['libelle'] . "</td>";
    echo "<td>" . $ligne['prix'] . "</td>";
    echo "<td>" . $ligne['remise'] . "</td>";
    echo "</tr>";
}

echo "</table>";






?>