<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SmsManager implements SmsGatewayInterface
{
    public function send(string $phone, string $message, ?int $userId = null, string $eventType = 'general'): bool
    {
        $driver = env('SMS_DRIVER', 'log');
        $status = 'sent';
        $error = null;

        try {
            if ($driver === 'sslwireless' && env('SSLWIRELESS_API_TOKEN')) {
                $res = Http::timeout(8)->post(env('SSLWIRELESS_URL', 'https://smsplus.sslwireless.com/api/v3/send-sms'), [
                    'api_token' => env('SSLWIRELESS_API_TOKEN'),
                    'sid' => env('SSLWIRELESS_SID'),
                    'msisdn' => $phone,
                    'sms' => $message,
                    'csms_id' => uniqid('parkly_'),
                ]);
                if (!$res->successful()) {
                    $status = 'failed';
                    $error = $res->body();
                }
            } elseif ($driver === 'bulksmsbd' && env('BULKSMSBD_API_KEY')) {
                $res = Http::timeout(8)->get('http://bulksmsbd.net/api/smsapi', [
                    'api_key' => env('BULKSMSBD_API_KEY'),
                    'type' => 'text',
                    'number' => $phone,
                    'senderid' => env('BULKSMSBD_SENDER_ID', 'Parkly'),
                    'message' => $message,
                ]);
                if (!$res->successful()) {
                    $status = 'failed';
                    $error = $res->body();
                }
            } else {
                Log::info("[Parkly SMS ({$driver})] To {$phone}: {$message}");
            }
        } catch (\Throwable $e) {
            $status = 'failed';
            $error = $e->getMessage();
            Log::warning("[Parkly SMS Error] {$e->getMessage()}");
        }

        try {
            DB::table('notification_logs')->insert([
                'user_id' => $userId,
                'channel' => 'sms',
                'event_type' => $eventType,
                'recipient' => $phone,
                'status' => $status,
                'error_message' => $error,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable) {
            // Ignore log write failure
        }

        return $status === 'sent';
    }
}

