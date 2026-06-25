<?php
include("config.php");

$name = $_POST['st_Name'];
$email = $_POST['st_Email'];
$phone = $_POST['st_Phone'];
$bio = $_POST['st_Bio'];
$cv = $_FILES["st_Cv"]["name"];
$apply = $_POST['apply_cp'];

$target_path = "../uploads/" . basename($_FILES['st_Cv']['name']);

if (!move_uploaded_file($_FILES['st_Cv']['tmp_name'], $target_path)) {
    $cv = '';
}

$sql = "INSERT INTO students (name,email,phone,bio,cv,apply) VALUES (:name,:email,:phone,:bio,:cv,:apply)";
$query = $dbConn->prepare($sql);
$query->bindparam(':name', $name);
$query->bindparam(':email', $email);
$query->bindparam(':phone', $phone);
$query->bindparam(':bio', $bio);
$query->bindparam(':cv', $cv);
$query->bindparam(':apply', $apply);
$query->execute();
$dbConn = null;



header("Location:../student/index.php");
