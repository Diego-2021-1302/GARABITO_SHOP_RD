<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\Cloudinary\CloudinaryService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function __construct(private CloudinaryService $cloudinary)
    {
    }

    /**
     * List all users
     */
    public function index(Request $request)
    {
        $query = User::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('whatsapp', 'like', "%{$search}%");
            });
        }

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        $users = $query->latest()->paginate(20);

        return response()->json($users);
    }

    /**
     * Store a new user
     */
    public function store(Request $request)
    {
        $this->normalizePermissions($request);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'phone' => 'nullable|string|max:20',
            'whatsapp' => 'nullable|string|max:32',
            'profile_photo' => 'nullable|image|mimes:jpeg,jpg,png,webp|max:5120',
            'password' => 'required|string|min:8',
            'role' => ['required', Rule::in([User::ROLE_ADMIN, User::ROLE_CUSTOMER, User::ROLE_VENDOR, User::ROLE_DRIVER, User::ROLE_STAFF])],
            'permissions' => 'nullable|array',
            'is_active' => 'boolean',
        ]);

        if ($request->hasFile('profile_photo')) {
            $validated['profile_photo'] = $this->cloudinary->upload($request->file('profile_photo'), 'user_profiles');
        } else {
            unset($validated['profile_photo']);
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? '',
            'whatsapp' => $validated['whatsapp'] ?? null,
            'profile_photo' => $validated['profile_photo'] ?? null,
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'permissions' => $validated['permissions'] ?? [],
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => 'Usuario creado exitosamente',
            'user' => $user
        ], 201);
    }

    /**
     * Update an existing user
     */
    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);
        $this->normalizePermissions($request);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => ['sometimes', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'phone' => 'nullable|string|max:20',
            'whatsapp' => 'nullable|string|max:32',
            'profile_photo' => 'nullable|image|mimes:jpeg,jpg,png,webp|max:5120',
            'password' => 'nullable|string|min:8',
            'role' => ['sometimes', Rule::in([User::ROLE_ADMIN, User::ROLE_CUSTOMER, User::ROLE_VENDOR, User::ROLE_DRIVER, User::ROLE_STAFF])],
            'permissions' => 'nullable|array',
            'is_active' => 'boolean',
        ]);

        if ($request->hasFile('profile_photo')) {
            $validated['profile_photo'] = $this->cloudinary->upload($request->file('profile_photo'), 'user_profiles');
        } else {
            unset($validated['profile_photo']);
        }

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);

        return response()->json([
            'message' => 'Usuario actualizado exitosamente',
            'user' => $user->fresh()
        ]);
    }

    private function normalizePermissions(Request $request): void
    {
        $permissions = $request->input('permissions');
        if (!is_string($permissions)) {
            return;
        }

        $decoded = json_decode($permissions, true);
        if (is_array($decoded)) {
            $request->merge(['permissions' => $decoded]);
        }
    }

    /**
     * Remove a user
     */
    public function destroy($id)
    {
        $user = User::findOrFail($id);

        // Prevent deleting the current authenticated admin or the last admin
        if ($user->id === auth()->id()) {
            return response()->json(['message' => 'No puedes eliminar tu propia cuenta'], 422);
        }

        $user->delete();

        return response()->json(['message' => 'Usuario eliminado correctamente']);
    }
}
