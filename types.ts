import React from 'react';

export interface StudentData {
  name: string;
  studentId: string;
  subject: string;
  drName?: string;
  college: string;
  department?: string;
  logo?: File | null;
  collegeLogo?: File | null;
}

export interface QuizData {
  name: string;
  studentId: string;
  questionText: string;
  questionImage?: File | null;
  collegeLogo?: File | null;
}

export interface GeneratedContent {
  text: string;
  imageUrl?: string;
}

export enum AppRoute {
  HOME = 'home',
  ASSIGNMENT = 'assignment',
  REPORT = 'report',
  PRESENTATION = 'presentation',
  QUIZ = 'quiz',
  SHEET = 'sheet',
  SUBSCRIPTION = 'subscription',
  SETTINGS = 'settings',
  LOGIN = 'login',
  PROFILE = 'profile',
  ADMIN = 'admin',
}

export interface UserCredits {
  available: number;
  isSubscribed: boolean;
  pendingRequest: boolean;
}

export interface SearchImage {
  title: string;
  link: string;
  thumbnail: string;
  contextLink: string;
}

// Firebase User Interface
export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  createdAt: Date;
  accountType: 'free' | 'monthly' | 'quarterly';
  subscriptionExpiresAt: Date | null;
  credits: number;
  totalCreditsUsed: number;
  isAdmin: boolean;
}

// Payment Request Interface
export interface PaymentRequest {
  id?: string;
  userId: string;
  userEmail: string;
  userName: string;
  phone: string;
  plan: 'monthly' | 'quarterly';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  reviewedAt: Date | null;
  reviewedBy: string | null;
}

// Usage Record Interface
export interface UsageRecord {
  id?: string;
  userId: string;
  action: 'assignment' | 'report' | 'presentation' | 'quiz' | 'sheet';
  creditsUsed: number;
  createdAt: Date;
  details: string;
}

// Notification Interface
export interface AppNotification {
  id?: string;
  userId: string;
  type: 'subscription_approved' | 'subscription_rejected' | 'generation_complete' | 'credits_low' | 'admin_message' | 'admin_broadcast';
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

