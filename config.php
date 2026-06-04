<?php
/**
 * Configuration for the AI Chatbot
 * Using DeepSeek API
 */

// Google Gemini API Key
define('API_KEY', 'AIzaSyCDp53167PEJnvYJP-CQfMBs-iinxz1Ixs');

// API Base URL (v1beta contains latest models like 1.5)
define('API_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta/models/');

// Available Gemini Models
const AVAILABLE_MODELS = [
    'gemini-1.5-flash' => 'gemini-1.5-flash-latest',
    'gemini-1.5-pro' => 'gemini-1.5-pro-latest'
];

// Default Model
define('DEFAULT_MODEL', 'gemini-1.5-flash-latest');

// Enable error reporting for debugging (disable in production)
ini_set('display_errors', 1);
error_reporting(E_ALL);
?>