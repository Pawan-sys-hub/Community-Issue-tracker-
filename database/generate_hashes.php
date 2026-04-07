<?php


// Admin password: Admin123
$admin_password = 'Admin123';
$admin_hash = password_hash($admin_password, PASSWORD_DEFAULT);


echo "Admin password hash for 'Admin123':\n";
echo $admin_hash . "\n\n";


echo "SQL Update Commands:\n";
echo "UPDATE users SET password = '$admin_hash' WHERE email = 'admin@nagriksewa.gov.np';\n";
?>
