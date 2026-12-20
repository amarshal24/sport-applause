export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      animator_creations: {
        Row: {
          animation_type: string
          background_type: string
          character_sport: string
          created_at: string
          id: string
          image_url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          animation_type: string
          background_type: string
          character_sport: string
          created_at?: string
          id?: string
          image_url: string
          user_id: string
        }
        Update: {
          animation_type?: string
          background_type?: string
          character_sport?: string
          created_at?: string
          id?: string
          image_url?: string
          user_id?: string
        }
        Relationships: []
      }
      app_invites: {
        Row: {
          created_at: string
          id: string
          invite_code: string
          invitee_email: string | null
          inviter_id: string
          status: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invite_code?: string
          invitee_email?: string | null
          inviter_id: string
          status?: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          invite_code?: string
          invitee_email?: string | null
          inviter_id?: string
          status?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      chat_message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          delivered_at: string | null
          id: string
          image_url: string | null
          read: boolean
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          image_url?: string | null
          read?: boolean
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          image_url?: string | null
          read?: boolean
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      comparison_history: {
        Row: {
          created_at: string
          height: string
          id: string
          matches: NonNullable<Json>
          overall_analysis: string | null
          position: string | null
          sport: string
          stats: Json | null
          user_id: string
          weight: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height: string
          id?: string
          matches: NonNullable<Json>
          overall_analysis?: string | null
          position?: string | null
          sport: string
          stats?: Json | null
          user_id: string
          weight: string
        }
        Update: {
          created_at?: string
          height?: string
          id?: string
          matches?: NonNullable<Json>
          overall_analysis?: string | null
          position?: string | null
          sport?: string
          stats?: Json | null
          user_id?: string
          weight?: string
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id: string
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      creator_game_builds: {
        Row: {
          creator_id: string
          game_id: string
          launch_url: string
        }
        ComputedFields: never
        Insert: {
          creator_id?: string
          game_id: string
          launch_url: string
        }
        Update: {
          creator_id?: string
          game_id?: string
          launch_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_game_builds_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: true
            referencedRelation: "creator_games"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_game_delivery: {
        Row: {
          game_id: string
          host_key_hash: string
          reviewed_at: string | null
          reviewed_by: string | null
          revision: string
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          game_id: string
          host_key_hash: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision?: string
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          game_id?: string
          host_key_hash?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision?: string
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "creator_game_delivery_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: true
            referencedRelation: "creator_games"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_game_launch_tokens: {
        Row: {
          buyer_id: string
          consumed_at: string | null
          delivery_revision: string
          environment: string
          expires_at: string
          game_id: string
          id: string
          preview: boolean
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          consumed_at?: string | null
          delivery_revision: string
          environment: string
          expires_at?: string
          game_id: string
          id?: string
          preview?: boolean
          token_hash: string
        }
        Update: {
          buyer_id?: string
          consumed_at?: string | null
          delivery_revision?: string
          environment?: string
          expires_at?: string
          game_id?: string
          id?: string
          preview?: boolean
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_game_launch_tokens_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "creator_games"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_game_orders: {
        Row: {
          amount_cents: number
          buyer_id: string
          created_at: string
          creator_id: string
          currency: string
          delivery_revision: string
          environment: string
          game_id: string
          id: string
          payment_intent_id: string | null
          platform_fee_cents: number
          reconciled_at: string | null
          refunded_cents: number
          settled_at: string | null
          status: string
          stripe_session_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          buyer_id: string
          created_at?: string
          creator_id: string
          currency?: string
          delivery_revision: string
          environment: string
          game_id: string
          id?: string
          payment_intent_id?: string | null
          platform_fee_cents: number
          reconciled_at?: string | null
          refunded_cents?: number
          settled_at?: string | null
          status?: string
          stripe_session_id?: string | null
          title: string
        }
        Update: {
          amount_cents?: number
          buyer_id?: string
          created_at?: string
          creator_id?: string
          currency?: string
          delivery_revision?: string
          environment?: string
          game_id?: string
          id?: string
          payment_intent_id?: string | null
          platform_fee_cents?: number
          reconciled_at?: string | null
          refunded_cents?: number
          settled_at?: string | null
          status?: string
          stripe_session_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_game_orders_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "creator_games"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_game_review_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          reason: string
          reporter_id: string
          review_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          reason: string
          reporter_id: string
          review_id: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          reason?: string
          reporter_id?: string
          review_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_game_review_reports_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "creator_game_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_game_reviews: {
        Row: {
          body: string
          buyer_id: string
          created_at: string
          environment: string
          game_id: string
          hidden_at: string | null
          hidden_by: string | null
          id: string
          rating: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          buyer_id: string
          created_at?: string
          environment: string
          game_id: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          rating: number
          updated_at?: string
        }
        Update: {
          body?: string
          buyer_id?: string
          created_at?: string
          environment?: string
          game_id?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          rating?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_game_reviews_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "creator_games"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_game_sale_controls: {
        Row: {
          game_id: string
          test_sales_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          game_id: string
          test_sales_enabled?: boolean
        }
        Update: {
          game_id?: string
          test_sales_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "creator_game_sale_controls_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: true
            referencedRelation: "creator_games"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_game_sales: {
        Row: {
          amount_cents: number
          buyer_id: string
          created_at: string
          creator_id: string
          creator_net_cents: number
          currency: string
          dispute_open: boolean
          environment: string
          game_id: string
          id: string
          order_id: string | null
          payment_reference: string
          payout_id: string | null
          payout_status: string
          platform_fee_cents: number
          reconciled_at: string | null
          refunded_cents: number
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          buyer_id: string
          created_at?: string
          creator_id: string
          creator_net_cents: number
          currency?: string
          dispute_open?: boolean
          environment: string
          game_id: string
          id?: string
          order_id?: string | null
          payment_reference: string
          payout_id?: string | null
          payout_status?: string
          platform_fee_cents: number
          reconciled_at?: string | null
          refunded_cents?: number
        }
        Update: {
          amount_cents?: number
          buyer_id?: string
          created_at?: string
          creator_id?: string
          creator_net_cents?: number
          currency?: string
          dispute_open?: boolean
          environment?: string
          game_id?: string
          id?: string
          order_id?: string | null
          payment_reference?: string
          payout_id?: string | null
          payout_status?: string
          platform_fee_cents?: number
          reconciled_at?: string | null
          refunded_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "creator_game_sales_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "creator_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_game_sales_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "creator_game_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_game_sales_payout_id_fkey"
            columns: ["payout_id"]
            isOneToOne: false
            referencedRelation: "payouts"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_games: {
        Row: {
          category: string
          created_at: string
          creator_id: string
          currency: string
          description: string
          id: string
          price_cents: number
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          creator_id?: string
          currency?: string
          description: string
          id?: string
          price_cents?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          creator_id?: string
          currency?: string
          description?: string
          id?: string
          price_cents?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      creator_memberships: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          creator_id: string
          current_period_end: string | null
          environment: string
          fan_id: string
          id: string
          price_cents: number
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          creator_id: string
          current_period_end?: string | null
          environment?: string
          fan_id: string
          id?: string
          price_cents?: number
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id: string
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          creator_id?: string
          current_period_end?: string | null
          environment?: string
          fan_id?: string
          id?: string
          price_cents?: number
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      creator_payouts: {
        Row: {
          created_at: string
          membership_enabled: boolean
          membership_price_cents: number
          payout_country: string | null
          payout_email: string | null
          payout_email_alerts: boolean
          payout_schedule: string
          payout_status: string
          tips_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          membership_enabled?: boolean
          membership_price_cents?: number
          payout_country?: string | null
          payout_email?: string | null
          payout_email_alerts?: boolean
          payout_schedule?: string
          payout_status?: string
          tips_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          membership_enabled?: boolean
          membership_price_cents?: number
          payout_country?: string | null
          payout_email?: string | null
          payout_email_alerts?: boolean
          payout_schedule?: string
          payout_status?: string
          tips_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_challenges: {
        Row: {
          challenge_date: string
          challenge_type: string
          created_at: string
          description: string
          game_id: string
          id: string
          reward_points: number
          target_score: number
        }
        ComputedFields: never
        Insert: {
          challenge_date?: string
          challenge_type: string
          created_at?: string
          description: string
          game_id: string
          id?: string
          reward_points?: number
          target_score: number
        }
        Update: {
          challenge_date?: string
          challenge_type?: string
          created_at?: string
          description?: string
          game_id?: string
          id?: string
          reward_points?: number
          target_score?: number
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      founders_club_applications: {
        Row: {
          admin_notes: string
          applicant_type: string
          confirmation_status: string
          created_at: string
          email: string
          id: string
          name: string
          reason: string
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string
          applicant_type: string
          confirmation_status?: string
          created_at?: string
          email: string
          id?: string
          name: string
          reason: string
          status?: string
        }
        Update: {
          admin_notes?: string
          applicant_type?: string
          confirmation_status?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          reason?: string
          status?: string
        }
        Relationships: []
      }
      founders_club_rate_limits: {
        Row: {
          attempts: number
          key_hash: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          key_hash: string
          window_start?: string
        }
        Update: {
          attempts?: number
          key_hash?: string
          window_start?: string
        }
        Relationships: []
      }
      founding100_applications: {
        Row: {
          admin_notes: string
          beta_interest: boolean
          created_at: string
          email: string
          id: string
          name: string
          newsletter_consent: boolean
          role: string
          social_username: string
          sport: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string
          beta_interest?: boolean
          created_at?: string
          email: string
          id?: string
          name: string
          newsletter_consent?: boolean
          role: string
          social_username?: string
          sport: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string
          beta_interest?: boolean
          created_at?: string
          email?: string
          id?: string
          name?: string
          newsletter_consent?: boolean
          role?: string
          social_username?: string
          sport?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      founding100_rate_limits: {
        Row: {
          attempts: number
          key_hash: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          key_hash: string
          window_start?: string
        }
        Update: {
          attempts?: number
          key_hash?: string
          window_start?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          accepted_at: string | null
          created_at: string
          friend_id: string
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          friend_id: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          friend_id?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      fx_purchases: {
        Row: {
          created_at: string
          environment: string
          id: string
          price_id: string
          refunded_at: string | null
          stripe_customer_id: string | null
          stripe_payment_intent_id: string | null
          stripe_session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment?: string
          id?: string
          price_id: string
          refunded_at?: string | null
          stripe_customer_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          environment?: string
          id?: string
          price_id?: string
          refunded_at?: string | null
          stripe_customer_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      fx_tracks: {
        Row: {
          avg_confidence: number | null
          clip_duration: number | null
          clip_key: string
          created_at: string
          health: string | null
          id: string
          label: string
          path: NonNullable<Json>
          updated_at: string
          user_id: string
          worst_confidence: number | null
        }
        ComputedFields: never
        Insert: {
          avg_confidence?: number | null
          clip_duration?: number | null
          clip_key: string
          created_at?: string
          health?: string | null
          id?: string
          label: string
          path: NonNullable<Json>
          updated_at?: string
          user_id: string
          worst_confidence?: number | null
        }
        Update: {
          avg_confidence?: number | null
          clip_duration?: number | null
          clip_key?: string
          created_at?: string
          health?: string | null
          id?: string
          label?: string
          path?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          worst_confidence?: number | null
        }
        Relationships: []
      }
      game_scores: {
        Row: {
          created_at: string
          game_id: string
          id: string
          score: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id: string
          id?: string
          score?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          id?: string
          score?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_sessions: {
        Row: {
          finished_at: string | null
          game_id: string
          id: string
          match_id: string | null
          score: number | null
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          finished_at?: string | null
          game_id: string
          id?: string
          match_id?: string | null
          score?: number | null
          started_at?: string
          user_id: string
        }
        Update: {
          finished_at?: string | null
          game_id?: string
          id?: string
          match_id?: string | null
          score?: number | null
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_sessions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "multiplayer_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      game_test_host_sessions: {
        Row: {
          delivery_revision: string
          expires_at: string
          id: string
          preview: boolean
          run_id: string
          secret_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          delivery_revision: string
          expires_at?: string
          id?: string
          preview: boolean
          run_id: string
          secret_hash: string
          user_id: string
        }
        Update: {
          delivery_revision?: string
          expires_at?: string
          id?: string
          preview?: boolean
          run_id?: string
          secret_hash?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_test_host_sessions_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "game_test_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      game_test_runs: {
        Row: {
          admin_id: string
          closed_at: string | null
          created_at: string
          creator_id: string
          game_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          closed_at?: string | null
          created_at?: string
          creator_id: string
          game_id: string
          id?: string
        }
        Update: {
          admin_id?: string
          closed_at?: string | null
          created_at?: string
          creator_id?: string
          game_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_test_runs_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: true
            referencedRelation: "creator_games"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          caption_vtt_url: string | null
          created_at: string
          description: string | null
          ended_at: string | null
          id: string
          replay_url: string | null
          scheduled_at: string | null
          started_at: string | null
          status: string
          stream_url: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
          viewers_count: number
        }
        ComputedFields: never
        Insert: {
          caption_vtt_url?: string | null
          created_at?: string
          description?: string | null
          ended_at?: string | null
          id?: string
          replay_url?: string | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          stream_url?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id: string
          viewers_count?: number
        }
        Update: {
          caption_vtt_url?: string | null
          created_at?: string
          description?: string | null
          ended_at?: string | null
          id?: string
          replay_url?: string | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          stream_url?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          viewers_count?: number
        }
        Relationships: []
      }
      marketplace_listings: {
        Row: {
          category: string
          condition: string
          created_at: string
          description: string | null
          fulfillment: string
          id: string
          images: string[] | null
          league: string | null
          location: string | null
          price: number
          shipping_cost: number | null
          size: string | null
          status: string
          team: string | null
          title: string
          updated_at: string
          user_id: string
          video_url: string | null
          views_count: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          condition?: string
          created_at?: string
          description?: string | null
          fulfillment?: string
          id?: string
          images?: string[] | null
          league?: string | null
          location?: string | null
          price: number
          shipping_cost?: number | null
          size?: string | null
          status?: string
          team?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_url?: string | null
          views_count?: number
        }
        Update: {
          category?: string
          condition?: string
          created_at?: string
          description?: string | null
          fulfillment?: string
          id?: string
          images?: string[] | null
          league?: string | null
          location?: string | null
          price?: number
          shipping_cost?: number | null
          size?: string | null
          status?: string
          team?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_url?: string | null
          views_count?: number
        }
        Relationships: []
      }
      member_birth_dates: {
        Row: {
          birth_date: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          birth_date: string
          created_at?: string
          user_id: string
        }
        Update: {
          birth_date?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_birth_dates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read: boolean
          recipient_id: string
          recruiting_video_id: string | null
          sender_id: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          read?: boolean
          recipient_id: string
          recruiting_video_id?: string | null
          sender_id: string
          subject: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read?: boolean
          recipient_id?: string
          recruiting_video_id?: string | null
          sender_id?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_recruiting_video_id_fkey"
            columns: ["recruiting_video_id"]
            isOneToOne: false
            referencedRelation: "recruiting_videos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      multiplayer_matches: {
        Row: {
          created_at: string
          ended_at: string | null
          game_id: string
          guest_finished_at: string | null
          guest_id: string | null
          guest_score: number | null
          host_finished_at: string | null
          host_id: string
          host_score: number | null
          id: string
          started_at: string | null
          status: string
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          game_id: string
          guest_finished_at?: string | null
          guest_id?: string | null
          guest_score?: number | null
          host_finished_at?: string | null
          host_id: string
          host_score?: number | null
          id?: string
          started_at?: string | null
          status?: string
          winner_id?: string | null
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          game_id?: string
          guest_finished_at?: string | null
          guest_id?: string | null
          guest_score?: number | null
          host_finished_at?: string | null
          host_id?: string
          host_score?: number | null
          id?: string
          started_at?: string | null
          status?: string
          winner_id?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      payouts: {
        Row: {
          account_last4: string | null
          amount_cents: number
          bank_name: string | null
          created_at: string
          currency: string
          environment: string
          failure_reason: string | null
          id: string
          marked_paid_by: string | null
          payment_method: string | null
          processed_at: string | null
          received_confirmed_at: string | null
          reference_number: string | null
          scheduled_for: string
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_last4?: string | null
          amount_cents?: number
          bank_name?: string | null
          created_at?: string
          currency?: string
          environment?: string
          failure_reason?: string | null
          id?: string
          marked_paid_by?: string | null
          payment_method?: string | null
          processed_at?: string | null
          received_confirmed_at?: string | null
          reference_number?: string | null
          scheduled_for?: string
          source?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_last4?: string | null
          amount_cents?: number
          bank_name?: string | null
          created_at?: string
          currency?: string
          environment?: string
          failure_reason?: string | null
          id?: string
          marked_paid_by?: string | null
          payment_method?: string | null
          processed_at?: string | null
          received_confirmed_at?: string | null
          reference_number?: string | null
          scheduled_for?: string
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      podcast_payments: {
        Row: {
          amount_cents: number
          created_at: string
          creator_id: string
          creator_net_cents: number
          currency: string
          environment: string
          id: string
          kind: string
          payer_id: string
          platform_fee_cents: number
          podcast_id: string | null
          refunded_at: string | null
          refunded_cents: number
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          stripe_subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          creator_id: string
          creator_net_cents?: number
          currency?: string
          environment?: string
          id?: string
          kind: string
          payer_id: string
          platform_fee_cents?: number
          podcast_id?: string | null
          refunded_at?: string | null
          refunded_cents?: number
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          creator_id?: string
          creator_net_cents?: number
          currency?: string
          environment?: string
          id?: string
          kind?: string
          payer_id?: string
          platform_fee_cents?: number
          podcast_id?: string | null
          refunded_at?: string | null
          refunded_cents?: number
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "podcast_payments_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
        ]
      }
      podcasts: {
        Row: {
          audio_url: string
          created_at: string
          description: string | null
          duration: number | null
          id: string
          is_premium: boolean
          likes_count: number
          plays_count: number
          thumbnail_url: string | null
          tips_enabled: boolean
          title: string
          unlock_price_cents: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_url: string
          created_at?: string
          description?: string | null
          duration?: number | null
          id?: string
          is_premium?: boolean
          likes_count?: number
          plays_count?: number
          thumbnail_url?: string | null
          tips_enabled?: boolean
          title: string
          unlock_price_cents?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          audio_url?: string
          created_at?: string
          description?: string | null
          duration?: number | null
          id?: string
          is_premium?: boolean
          likes_count?: number
          plays_count?: number
          thumbnail_url?: string | null
          tips_enabled?: boolean
          title?: string
          unlock_price_cents?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reposts: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reposts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_reposts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_views: {
        Row: {
          created_at: string
          id: string
          post_id: string
          viewer_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          viewer_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          viewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "post_views_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          comments_count: number
          content: string
          created_at: string
          id: string
          image_url: string | null
          likes_count: number
          music_end_time: number | null
          music_fade_in: number | null
          music_fade_out: number | null
          music_start_time: number | null
          music_title: string | null
          music_url: string | null
          updated_at: string
          user_id: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          comments_count?: number
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          likes_count?: number
          music_end_time?: number | null
          music_fade_in?: number | null
          music_fade_out?: number | null
          music_start_time?: number | null
          music_title?: string | null
          music_url?: string | null
          updated_at?: string
          user_id: string
          video_url?: string | null
        }
        Update: {
          comments_count?: number
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          likes_count?: number
          music_end_time?: number | null
          music_fade_in?: number | null
          music_fade_out?: number | null
          music_start_time?: number | null
          music_title?: string | null
          music_url?: string | null
          updated_at?: string
          user_id?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          anime_filter_intensity: number | null
          anime_filter_preference: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          full_name: string | null
          id: string
          profile_video_caption: string | null
          profile_video_caption_vtt: string | null
          profile_video_url: string | null
          role: string
          sports: string[] | null
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          anime_filter_intensity?: number | null
          anime_filter_preference?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          profile_video_caption?: string | null
          profile_video_caption_vtt?: string | null
          profile_video_url?: string | null
          role?: string
          sports?: string[] | null
          updated_at?: string
          username: string
        }
        Update: {
          anime_filter_intensity?: number | null
          anime_filter_preference?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          profile_video_caption?: string | null
          profile_video_caption_vtt?: string | null
          profile_video_url?: string | null
          role?: string
          sports?: string[] | null
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      public_subscriptions: {
        Row: {
          consent_version: string
          consented_at: string
          created_at: string
          email: string
          events_consent: boolean
          id: string
          interests: string[]
          newsletter_consent: boolean
          unsubscribe_hash: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          consent_version?: string
          consented_at?: string
          created_at?: string
          email: string
          events_consent?: boolean
          id?: string
          interests: string[]
          newsletter_consent?: boolean
          unsubscribe_hash: string
          unsubscribed_at?: string | null
        }
        Update: {
          consent_version?: string
          consented_at?: string
          created_at?: string
          email?: string
          events_consent?: boolean
          id?: string
          interests?: string[]
          newsletter_consent?: boolean
          unsubscribe_hash?: string
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      recruiter_interests: {
        Row: {
          athlete_id: string
          created_at: string
          id: string
          interest_level: number
          notes: string | null
          recruiter_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          id?: string
          interest_level: number
          notes?: string | null
          recruiter_id: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          id?: string
          interest_level?: number
          notes?: string | null
          recruiter_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      recruiting_videos: {
        Row: {
          created_at: string
          description: string | null
          featured: boolean
          graduation_year: number | null
          height: string | null
          id: string
          location: string | null
          position: string | null
          school: string | null
          sport: string
          stats: Json | null
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
          video_url: string
          views_count: number
          weight: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          featured?: boolean
          graduation_year?: number | null
          height?: string | null
          id?: string
          location?: string | null
          position?: string | null
          school?: string | null
          sport: string
          stats?: Json | null
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_url: string
          views_count?: number
          weight?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          featured?: boolean
          graduation_year?: number | null
          height?: string | null
          id?: string
          location?: string | null
          position?: string | null
          school?: string | null
          sport?: string
          stats?: Json | null
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_url?: string
          views_count?: number
          weight?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recruiting_videos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_searches: {
        Row: {
          alerts_enabled: boolean
          category: string | null
          created_at: string
          id: string
          last_checked_at: string
          max_price: number | null
          min_price: number | null
          name: string
          query: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alerts_enabled?: boolean
          category?: string | null
          created_at?: string
          id?: string
          last_checked_at?: string
          max_price?: number | null
          min_price?: number | null
          name: string
          query?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          alerts_enabled?: boolean
          category?: string | null
          created_at?: string
          id?: string
          last_checked_at?: string
          max_price?: number | null
          min_price?: number | null
          name?: string
          query?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      stories: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          image_url: string
          user_id: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          image_url: string
          user_id: string
          views_count?: number
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          image_url?: string
          user_id?: string
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "stories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      story_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_reactions_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      stream_highlights: {
        Row: {
          created_at: string
          id: string
          label: string
          stream_id: string
          timestamp_seconds: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          stream_id: string
          timestamp_seconds: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          stream_id?: string
          timestamp_seconds?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stream_highlights_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "live_streams"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_consent_events: {
        Row: {
          action: string
          events_consent: boolean
          id: string
          newsletter_consent: boolean
          recorded_at: string
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          events_consent: boolean
          id?: string
          newsletter_consent: boolean
          recorded_at?: string
          subscription_id: string
        }
        Update: {
          action?: string
          events_consent?: boolean
          id?: string
          newsletter_consent?: boolean
          recorded_at?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_consent_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "public_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          price_id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      top_five_videos: {
        Row: {
          created_at: string
          description: string | null
          id: string
          position: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
          video_url: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          position: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_url: string
          views_count?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          position?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_url?: string
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "top_five_videos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          id: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
          level: string
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
          level?: string
          note?: string | null
          updated_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
          level?: string
          note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_daily_challenges: {
        Row: {
          challenge_id: string
          completed: boolean
          completed_at: string | null
          created_at: string
          id: string
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          score: number
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_daily_challenges_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "daily_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      user_suspensions: {
        Row: {
          created_at: string
          reason: string | null
          suspended_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reason?: string | null
          suspended_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          reason?: string | null
          suspended_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_suspensions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      video_drafts: {
        Row: {
          caption: string | null
          created_at: string
          edit_state: NonNullable<Json>
          id: string
          updated_at: string
          user_id: string
          video_description: string | null
          video_title: string | null
          video_url: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          edit_state?: NonNullable<Json>
          id?: string
          updated_at?: string
          user_id: string
          video_description?: string | null
          video_title?: string | null
          video_url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          edit_state?: NonNullable<Json>
          id?: string
          updated_at?: string
          user_id?: string
          video_description?: string | null
          video_title?: string | null
          video_url?: string
        }
        Relationships: []
      }
      watch_later: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_friend_request: {
        Args: { _friendship_id: string }
        Returns: undefined
      }
      allocate_reference_game_payout: {
        Args: { _run_id: string }
        Returns: string
      }
      begin_creator_game_order: {
        Args: { _buyer_id: string; _game_id: string }
        Returns: Json
      }
      begin_reference_host_session: {
        Args: { _run_id: string; _session_hash: string; _token: string }
        Returns: Json
      }
      birth_date_problem: { Args: { _birth_date: string }; Returns: string }
      can_direct_message: { Args: { _recipient: string }; Returns: boolean }
      can_purchase_creator_game_test: {
        Args: { _game_id: string }
        Returns: boolean
      }
      can_read_podcast_object: {
        Args: { _name: string; _user_id: string }
        Returns: boolean
      }
      can_review_creator_game: {
        Args: { _environment: string; _game_id: string }
        Returns: boolean
      }
      check_creator_game_host_access: {
        Args: {
          _game_id: string
          _host_key: string
          _preview: boolean
          _revision: string
          _user_id: string
        }
        Returns: boolean
      }
      check_reference_host_session: { Args: { _hash: string }; Returns: Json }
      configure_creator_game_host: {
        Args: { _game_id: string }
        Returns: string
      }
      confirm_payout_received: {
        Args: { _payout_id: string }
        Returns: undefined
      }
      consume_founders_club_limit: {
        Args: { _key_hash: string }
        Returns: boolean
      }
      consume_founding100_limit: {
        Args: { _key_hash: string }
        Returns: boolean
      }
      create_public_subscription: {
        Args: {
          _email: string
          _events: boolean
          _hash: string
          _interests: string[]
          _newsletter: boolean
        }
        Returns: string
      }
      delete_member_data: { Args: { _user_id: string }; Returns: undefined }
      dispute_creator_game_order: {
        Args: { _environment: string; _open: boolean; _payment_intent: string }
        Returns: undefined
      }
      ensure_daily_challenges: {
        Args: Record<PropertyKey, never>
        Returns: {
          challenge_date: string
          challenge_type: string
          created_at: string
          description: string
          game_id: string
          id: string
          reward_points: number
          target_score: number
        }[]
        SetofOptions: {
          from: "*"
          to: "daily_challenges"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      finish_game_session: {
        Args: { _score: number; _session_id: string; _streak?: number }
        Returns: Json
      }
      founding100_approved_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      game_score_limit: {
        Args: { _elapsed: number; _game_id: string }
        Returns: number
      }
      get_creator_game_delivery: {
        Args: { _game_id: string }
        Returns: {
          configured: boolean
          reviewed_at: string
          verified_at: string
        }[]
      }
      get_creator_pricing: {
        Args: { _creator_ids: string[] }
        Returns: {
          membership_enabled: boolean
          membership_price_cents: number
          tips_enabled: boolean
          user_id: string
        }[]
      }
      get_invite_by_code: {
        Args: { _invite_code: string }
        Returns: {
          created_at: string
          id: string
          invite_code: string
          inviter_id: string
          status: string
        }[]
      }
      get_my_founder_benefits: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_trending_highlights: {
        Args: { _days?: number; _limit?: number; _sport?: string }
        Returns: {
          applause_count: number
          avatar_url: string
          comments_count: number
          content: string
          created_at: string
          full_name: string
          image_url: string
          likes_count: number
          post_id: string
          score: number
          sports: string[]
          user_id: string
          username: string
          video_url: string
          views_count: number
        }[]
      }
      has_fx_access: {
        Args: { check_env?: string; user_uuid: string }
        Returns: boolean
      }
      has_podcast_access: {
        Args: { _podcast_id: string; _user_id: string }
        Returns: boolean
      }
      has_role: { Args: { _role: string; _user_id: string }; Returns: boolean }
      is_blocked_between: { Args: { _a: string; _b: string }; Returns: boolean }
      is_hidden_author: { Args: { _author: string }; Returns: boolean }
      is_suspended: { Args: { _user_id: string }; Returns: boolean }
      join_multiplayer_match: {
        Args: { _match_id: string }
        Returns: {
          created_at: string
          ended_at: string | null
          game_id: string
          guest_finished_at: string | null
          guest_id: string | null
          guest_score: number | null
          host_finished_at: string | null
          host_id: string
          host_score: number | null
          id: string
          started_at: string | null
          status: string
          winner_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "multiplayer_matches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      launch_creator_game: { Args: { _game_id: string }; Returns: string }
      mark_payout_paid: {
        Args: {
          _bank_name: string
          _last4: string
          _method: string
          _payout_id: string
          _reference: string
        }
        Returns: undefined
      }
      minimum_member_age: { Args: Record<PropertyKey, never>; Returns: number }
      moderate_creator_game_review: {
        Args: { _action: string; _report_id: string }
        Returns: undefined
      }
      redeem_app_invite: { Args: { _invite_code: string }; Returns: string }
      redeem_creator_game_launch: {
        Args: { _game_id: string; _host_key: string; _token: string }
        Returns: Json
      }
      refund_creator_game_order: {
        Args: {
          _environment: string
          _payment_intent: string
          _refunded: number
        }
        Returns: undefined
      }
      report_creator_game_review: {
        Args: { _details: string; _reason: string; _review_id: string }
        Returns: undefined
      }
      request_creator_game_launch: {
        Args: { _environment: string; _game_id: string }
        Returns: Json
      }
      review_creator_game: {
        Args: { _approve: boolean; _game_id: string }
        Returns: undefined
      }
      review_creator_game_delivery: {
        Args: { _game_id: string }
        Returns: undefined
      }
      schedule_creator_game_test_payout: {
        Args: { _creator_id: string }
        Returns: string
      }
      set_my_birth_date: { Args: { _birth_date: string }; Returns: string }
      settle_creator_game_order: {
        Args: {
          _amount: number
          _currency: string
          _environment: string
          _order_id: string
          _payment_intent: string
          _session_id: string
        }
        Returns: undefined
      }
      start_game_session: {
        Args: { _game_id: string; _match_id?: string }
        Returns: string
      }
      submit_creator_game_review: {
        Args: {
          _body: string
          _environment: string
          _game_id: string
          _rating: number
        }
        Returns: string
      }
      unsubscribe_public_subscription: {
        Args: { _hash: string; _scope: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
