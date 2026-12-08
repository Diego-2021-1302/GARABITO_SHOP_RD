<?php

namespace App\Http\Controllers;

use App\Models\Message;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class MessageController extends Controller
{
    /**
     * Get messages for the current user (Client side)
     */
    public function getUserMessages()
    {
        Message::where('user_id', Auth::id())
            ->where('sender_type', 'admin')
            ->where('is_read', false)
            ->update(['is_read' => true]);

        $messages = Message::where('user_id', Auth::id())
            ->with(['admin'])
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json($messages);
    }

    public function unreadCount()
    {
        $user = Auth::user();
        $query = Message::where('is_read', false);

        if ($user->role === User::ROLE_CUSTOMER) {
            $query->where('user_id', $user->id)->where('sender_type', 'admin');
        } elseif (in_array($user->role, [User::ROLE_ADMIN, User::ROLE_STAFF], true)) {
            $query->where('sender_type', 'user');
        } else {
            return response()->json(['count' => 0]);
        }

        return response()->json(['count' => $query->count()]);
    }

    /**
     * Send message as a user (Client side)
     */
    public function sendMessageAsUser(Request $request)
    {
        $request->validate([
            'content' => 'required|string',
        ]);

        $message = Message::create([
            'user_id' => Auth::id(),
            'content' => $request->content,
            'sender_type' => 'user',
            'is_read' => false,
        ]);

        return response()->json($message, 201);
    }

    /**
     * Get all conversations for Admin (Admin side)
     */
    public function getAdminConversations()
    {
        // Get unique users who have sent messages, with their last message
        $conversations = User::whereHas('messages')
            ->with(['messages' => function ($query) {
                $query->latest();
            }])
            ->get()
            ->map(function ($user) {
                $lastMessage = $user->messages->first();
                $unreadCount = $user->messages()
                    ->where('sender_type', 'user')
                    ->where('is_read', false)
                    ->count();

                return [
                    'user_id' => $user->id,
                    'user_name' => $user->name,
                    'user_email' => $user->email,
                    'last_message' => $lastMessage->content,
                    'last_message_time' => $lastMessage->created_at,
                    'unread_count' => $unreadCount,
                ];
            })
            ->sortByDesc('last_message_time')
            ->values();

        return response()->json($conversations);
    }

    public function searchCustomers(Request $request)
    {
        $validated = $request->validate([
            'search' => 'required|string|min:2|max:100',
        ]);
        $search = trim($validated['search']);

        $customers = User::query()
            ->where('role', User::ROLE_CUSTOMER)
            ->where(function ($query) use ($search) {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            })
            ->select(['id', 'name', 'email'])
            ->orderBy('name')
            ->limit(10)
            ->get();

        return response()->json($customers);
    }

    /**
     * Get messages with a specific user for Admin
     */
    public function getAdminMessagesWithUser($userId)
    {
        $customer = User::where('role', User::ROLE_CUSTOMER)->findOrFail($userId);

        Message::where('user_id', $customer->id)
            ->where('sender_type', 'user')
            ->where('is_read', false)
            ->update(['is_read' => true]);

        $messages = Message::where('user_id', $userId)
            ->with(['user', 'admin'])
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json($messages);
    }

    /**
     * Send message as Admin
     */
    public function sendMessageAsAdmin(Request $request, $userId)
    {
        $customer = User::where('role', User::ROLE_CUSTOMER)->findOrFail($userId);
        $request->validate([
            'content' => 'required|string|max:10000',
        ]);

        $message = Message::create([
            'user_id' => $customer->id,
            'admin_id' => Auth::id(),
            'content' => $request->content,
            'sender_type' => 'admin',
            'is_read' => false,
        ]);

        return response()->json($message->load(['admin', 'user']), 201);
    }
}
