<?php
// If the React production build exists, serve it directly.
// In development, Vite (port 5173) runs separately.
$reactBuild = __DIR__ . '/public/app/index.html';
if (file_exists($reactBuild)) {
    readfile($reactBuild);
    exit;
}

// Fallback: legacy PHP panel routing
session_start();
if (!isset($_SESSION['id'], $_SESSION['user_role_id'])) {
    header('location:login.php');
    exit;
}
$t = $_SESSION['user_role_id'];
if ($t == "1")      { header('location:admin/index.php');   exit; }
elseif ($t == "2")  { header('location:company/index.php'); exit; }
elseif ($t == "3")  { header('location:collage/index.php'); exit; }
elseif ($t == "4")  { header('location:student/index.php'); exit; }
else                { header('location:login.php');          exit; }
?>