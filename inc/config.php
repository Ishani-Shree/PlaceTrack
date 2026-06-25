<?php 
	define("HOST","localhost");
	define("DB_USER","root");
	define("DB_PASS","");
	define("DB_NAME","demo");
	
	
	$conn = mysqli_connect(HOST,DB_USER,DB_PASS,DB_NAME);
	
	if(!$conn)
	{
		die(mysqli_error($conn));
	}
	
	
	
	function getUserAccessRoleByID($id)
	{
		global $conn;

		$stmt = mysqli_prepare($conn, "SELECT user_role FROM tbl_user_role WHERE id = ?");
		mysqli_stmt_bind_param($stmt, 'i', $id);
		mysqli_stmt_execute($stmt);
		$rs = mysqli_stmt_get_result($stmt);
		$row = mysqli_fetch_assoc($rs);

		return $row['user_role'];
	}
	
?>