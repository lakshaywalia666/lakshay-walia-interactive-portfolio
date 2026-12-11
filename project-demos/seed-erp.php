<?php
require getcwd().'/vendor/autoload.php';
$app = require getcwd().'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
$user = App\Models\User::firstOrCreate(['username'=>'demo'], [
    'name'=>'Demo Operator', 'email'=>'operator@example.invalid', 'password'=>Illuminate\Support\Facades\Hash::make(bin2hex(random_bytes(24))),
    'status'=>'active', 'require_password_change'=>false
]);
$role=Spatie\Permission\Models\Role::where('name','Viewer')->firstOrFail();
$user->assignRole($role);
