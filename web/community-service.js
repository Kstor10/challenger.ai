// Community Service for Challenger.AI
// Handles community & social features with Supabase integration

import { supabase } from './supabase.js';
import { getCurrentUser } from './supabase.js';

/**
 * Get the activity feed for a user
 * @param {string} userId - The user's ID
 * @param {number} limit - Maximum number of activities to return
 * @param {number} offset - Offset for pagination
 * @returns {Promise<Object>} - Activity feed data and count
 */
export async function getActivityFeed(userId, limit = 10, offset = 0) {
  try {
    // Get friends list for the user
    const { data: friends } = await supabase
      .from('user_connections')
      .select('connected_user_id')
      .eq('user_id', userId)
      .eq('status', 'accepted');
    
    // Create an array of user IDs to include in the feed (user + friends)
    const userIds = [userId];
    if (friends && friends.length > 0) {
      userIds.push(...friends.map(f => f.connected_user_id));
    }
    
    // Get community/global activities
    const { data: activities, error, count } = await supabase
      .from('activity_feed')
      .select(`
        *,
        user:profiles!activity_feed_user_id_fkey(id, username, avatar_url),
        challenge:challenges(id, title, type, difficulty, xp_reward, token_reward),
        event:community_events(id, name, start_date, end_date)
      `, { count: 'exact' })
      .in('user_id', userIds)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    
    if (error) throw error;
    
    // Get reactions for these activities
    const activityIds = activities.map(a => a.id);
    const { data: reactions } = await supabase
      .from('activity_reactions')
      .select('*')
      .in('activity_id', activityIds);
    
    // Get comments for these activities
    const { data: comments } = await supabase
      .from('activity_comments')
      .select('*, user:profiles!activity_comments_user_id_fkey(id, username, avatar_url)')
      .in('activity_id', activityIds)
      .order('created_at', { ascending: true });
    
    // Process the activities with reactions and comments
    const processedActivities = activities.map(activity => {
      const activityReactions = reactions ? reactions.filter(r => r.activity_id === activity.id) : [];
      const activityComments = comments ? comments.filter(c => c.activity_id === activity.id) : [];
      
      // Count reaction types
      const reactionCounts = {};
      activityReactions.forEach(reaction => {
        if (!reactionCounts[reaction.reaction_type]) {
          reactionCounts[reaction.reaction_type] = 0;
        }
        reactionCounts[reaction.reaction_type]++;
      });
      
      // Check if the current user has reacted
      const userReactions = {};
      Object.keys(reactionCounts).forEach(type => {
        userReactions[type] = activityReactions.some(r => 
          r.user_id === userId && r.reaction_type === type
        );
      });
      
      return {
        ...activity,
        reactions: reactionCounts,
        comments: activityComments,
        user_reactions: userReactions
      };
    });
    
    return { 
      data: processedActivities, 
      count, 
      hasMore: offset + limit < count 
    };
  } catch (error) {
    console.error('Error getting activity feed:', error);
    throw error;
  }
}

/**
 * Post a new activity
 * @param {string} userId - The user's ID
 * @param {Object} activity - The activity data
 * @returns {Promise<Object>} - The created activity
 */
export async function postActivity(userId, activity) {
  try {
    const { data, error } = await supabase
      .from('activity_feed')
      .insert({
        ...activity,
        user_id: userId,
        created_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error posting activity:', error);
    throw error;
  }
}

/**
 * Add a reaction to an activity
 * @param {string} userId - The user's ID
 * @param {string} activityId - The activity ID
 * @param {string} reactionType - The reaction type (like, congrats, etc.)
 * @returns {Promise<Object>} - The created reaction
 */
export async function addReaction(userId, activityId, reactionType) {
  try {
    // Check if the user has already reacted
    const { data: existingReaction } = await supabase
      .from('activity_reactions')
      .select('id')
      .eq('user_id', userId)
      .eq('activity_id', activityId)
      .eq('reaction_type', reactionType)
      .single();
    
    if (existingReaction) {
      // If reaction exists, remove it (toggle behavior)
      const { data, error } = await supabase
        .from('activity_reactions')
        .delete()
        .eq('id', existingReaction.id)
        .select()
        .single();
      
      if (error) throw error;
      return { ...data, removed: true };
    } else {
      // Add new reaction
      const { data, error } = await supabase
        .from('activity_reactions')
        .insert({
          user_id: userId,
          activity_id: activityId,
          reaction_type: reactionType,
          created_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (error) throw error;
      return { ...data, added: true };
    }
  } catch (error) {
    console.error('Error adding/removing reaction:', error);
    throw error;
  }
}

/**
 * Add a comment to an activity
 * @param {string} userId - The user's ID
 * @param {string} activityId - The activity ID
 * @param {string} content - The comment content
 * @returns {Promise<Object>} - The created comment
 */
export async function addComment(userId, activityId, content) {
  try {
    const { data, error } = await supabase
      .from('activity_comments')
      .insert({
        user_id: userId,
        activity_id: activityId,
        content,
        created_at: new Date().toISOString()
      })
      .select('*, user:profiles!activity_comments_user_id_fkey(id, username, avatar_url)')
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error adding comment:', error);
    throw error;
  }
}

/**
 * Get trending challenges
 * @param {number} limit - Maximum number of challenges to return
 * @returns {Promise<Array>} - Array of trending challenges
 */
export async function getTrendingChallenges(limit = 5) {
  try {
    // Get challenges with the most active users in the last 7 days
    const { data, error } = await supabase
      .rpc('get_trending_challenges', { limit_count: limit });
    
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error getting trending challenges:', error);
    return [];
  }
}

/**
 * Get suggested friends for a user
 * @param {string} userId - The user's ID
 * @param {number} limit - Maximum number of suggestions to return
 * @returns {Promise<Array>} - Array of suggested friends
 */
export async function getSuggestedFriends(userId, limit = 5) {
  try {
    // Get user's profile to check interests
    const { data: profile } = await supabase
      .from('profiles')
      .select('interests, preferred_challenge_types')
      .eq('id', userId)
      .single();
    
    // Get existing connections to exclude them
    const { data: connections } = await supabase
      .from('user_connections')
      .select('connected_user_id')
      .eq('user_id', userId);
    
    const excludeIds = connections ? connections.map(c => c.connected_user_id) : [];
    excludeIds.push(userId); // Also exclude the user themselves
    
    // Find users with similar interests or challenge types
    let query = supabase
      .from('profiles')
      .select('id, username, avatar_url, interests, preferred_challenge_types')
      .not('id', 'in', `(${excludeIds.join(',')})`)
      .limit(limit);
    
    if (profile && profile.interests && profile.interests.length > 0) {
      // Find users with at least one matching interest
      // This is a simplified approach for demo purposes
      // In a real app, you'd use more sophisticated matching
      const matchQuery = profile.interests.map(interest => `interests.cs.{'${interest}'}`).join(',');
      query = query.or(matchQuery);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    
    // Calculate similarity score and add similarity reason
    return (data || []).map(user => {
      let similarityScore = 0;
      let similarityReason = '';
      
      if (profile && profile.interests && user.interests) {
        const matchingInterests = profile.interests.filter(interest => 
          user.interests.includes(interest)
        );
        
        if (matchingInterests.length > 0) {
          similarityScore += matchingInterests.length * 2;
          similarityReason = `${matchingInterests.length} shared interests`;
        }
      }
      
      if (profile && profile.preferred_challenge_types && user.preferred_challenge_types) {
        const matchingTypes = profile.preferred_challenge_types.filter(type => 
          user.preferred_challenge_types.includes(type)
        );
        
        if (matchingTypes.length > 0) {
          similarityScore += matchingTypes.length;
          
          if (similarityReason) {
            similarityReason += ' & ';
          }
          
          similarityReason += 'similar challenge preferences';
        }
      }
      
      if (!similarityReason) {
        similarityReason = 'suggested based on activity';
      }
      
      return {
        ...user,
        similarity_score: similarityScore,
        similarity_reason: similarityReason
      };
    }).sort((a, b) => b.similarity_score - a.similarity_score);
  } catch (error) {
    console.error('Error getting suggested friends:', error);
    return [];
  }
}

/**
 * Send a friend request
 * @param {string} userId - The user's ID
 * @param {string} targetUserId - The target user's ID
 * @returns {Promise<Object>} - The created connection
 */
export async function sendFriendRequest(userId, targetUserId) {
  try {
    // Check if connection already exists
    const { data: existingConnection } = await supabase
      .from('user_connections')
      .select('id, status')
      .or(`user_id.eq.${userId},connected_user_id.eq.${userId}`)
      .or(`user_id.eq.${targetUserId},connected_user_id.eq.${targetUserId}`)
      .maybeSingle();
    
    if (existingConnection) {
      return { 
        error: true, 
        message: `Connection already exists with status: ${existingConnection.status}`
      };
    }
    
    // Create new connection
    const { data, error } = await supabase
      .from('user_connections')
      .insert({
        user_id: userId,
        connected_user_id: targetUserId,
        status: 'pending',
        created_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    
    // Create notification for target user
    await supabase
      .from('notifications')
      .insert({
        user_id: targetUserId,
        type: 'friend_request',
        content: 'You have a new friend request',
        source_id: userId,
        created_at: new Date().toISOString(),
        is_read: false
      });
    
    return { data, success: true };
  } catch (error) {
    console.error('Error sending friend request:', error);
    throw error;
  }
}

/**
 * Get community events
 * @param {number} limit - Maximum number of events to return
 * @returns {Promise<Array>} - Array of community events
 */
export async function getCommunityEvents(limit = 5) {
  try {
    const now = new Date().toISOString();
    
    // Get upcoming events
    const { data: events, error } = await supabase
      .from('community_events')
      .select(`
        *,
        participants:event_participants(user_id, profiles(id, username, avatar_url))
      `)
      .gt('end_date', now)
      .order('start_date', { ascending: true })
      .limit(limit);
    
    if (error) throw error;
    
    // Process events to include participant count
    return (events || []).map(event => ({
      ...event,
      participant_count: event.participants ? event.participants.length : 0,
      featured_participants: event.participants ? 
        event.participants.slice(0, 3).map(p => p.profiles) : []
    }));
  } catch (error) {
    console.error('Error getting community events:', error);
    return [];
  }
}

/**
 * Join a community event
 * @param {string} userId - The user's ID
 * @param {string} eventId - The event ID
 * @returns {Promise<Object>} - Result of joining the event
 */
export async function joinCommunityEvent(userId, eventId) {
  try {
    // Check if already joined
    const { data: existingParticipant } = await supabase
      .from('event_participants')
      .select('id')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .maybeSingle();
    
    if (existingParticipant) {
      return { 
        error: true, 
        message: 'You have already joined this event' 
      };
    }
    
    // Join the event
    const { data, error } = await supabase
      .from('event_participants')
      .insert({
        user_id: userId,
        event_id: eventId,
        joined_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    
    // Post to activity feed
    const { data: event } = await supabase
      .from('community_events')
      .select('name')
      .eq('id', eventId)
      .single();
    
    if (event) {
      await postActivity(userId, {
        type: 'event_join',
        text: `joined the "${event.name}" community event`,
        event_id: eventId
      });
    }
    
    return { data, success: true };
  } catch (error) {
    console.error('Error joining community event:', error);
    throw error;
  }
}

/**
 * Get user's referral link
 * @param {string} userId - The user's ID
 * @returns {Promise<string>} - Referral link
 */
export async function getReferralLink(userId) {
  try {
    // Get username for referral link
    const { data: profile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', userId)
      .single();
    
    if (!profile || !profile.username) {
      return `https://challenger.ai/ref/${userId.substring(0, 8)}`;
    }
    
    return `https://challenger.ai/ref/${profile.username}`;
  } catch (error) {
    console.error('Error getting referral link:', error);
    return `https://challenger.ai/ref/${userId.substring(0, 8)}`;
  }
}

/**
 * Share an achievement or challenge
 * @param {string} userId - The user's ID
 * @param {Object} shareData - Data to share
 * @returns {Promise<Object>} - The created activity
 */
export async function shareAchievement(userId, shareData) {
  try {
    const { challengeId, challengeStatus, text, type = 'challenge_completed' } = shareData;
    
    // Get challenge details
    const { data: challenge } = await supabase
      .from('challenges')
      .select('*')
      .eq('id', challengeId)
      .single();
    
    // Create activity
    const { data, error } = await supabase
      .from('activity_feed')
      .insert({
        user_id: userId,
        type,
        text: text || 'shared an achievement',
        challenge_id: challengeId,
        challenge_status: challengeStatus,
        created_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    return { ...data, challenge };
  } catch (error) {
    console.error('Error sharing achievement:', error);
    throw error;
  }
}

/**
 * Initialize real-time subscriptions for community features
 * @param {string} userId - The user's ID
 * @param {Object} callbacks - Callback functions for different events
 */
export function initializeCommunityRealtime(userId, callbacks = {}) {
  // Subscribe to new comments on user's activities
  const commentSubscription = supabase
    .channel('community-comments')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'activity_comments',
      filter: `activity_id=in.(select id from activity_feed where user_id='${userId}')`
    }, (payload) => {
      if (callbacks.onNewComment) {
        callbacks.onNewComment(payload.new);
      }
    })
    .subscribe();
  
  // Subscribe to new reactions on user's activities
  const reactionSubscription = supabase
    .channel('community-reactions')
    .on('postgres_changes', {
      event: '*', // INSERT, UPDATE, DELETE
      schema: 'public',
      table: 'activity_reactions',
      filter: `activity_id=in.(select id from activity_feed where user_id='${userId}')`
    }, (payload) => {
      if (callbacks.onReactionChange) {
        callbacks.onReactionChange(payload);
      }
    })
    .subscribe();
  
  // Subscribe to new friend requests
  const friendRequestSubscription = supabase
    .channel('friend-requests')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'user_connections',
      filter: `connected_user_id='${userId}' and status='pending'`
    }, (payload) => {
      if (callbacks.onNewFriendRequest) {
        callbacks.onNewFriendRequest(payload.new);
      }
    })
    .subscribe();
  
  return {
    cleanup: () => {
      supabase.removeChannel(commentSubscription);
      supabase.removeChannel(reactionSubscription);
      supabase.removeChannel(friendRequestSubscription);
    }
  };
}

// Generate a referral link for the current user
export async function generateReferralLink(userId) {
    try {
        if (!userId) {
            throw new Error('User ID is required to generate a referral link');
        }
        
        // Get user profile to check if they have a username
        const { data: profile, error } = await getProfile(userId);
        
        if (error) {
            console.error('Error getting profile for referral link:', error);
            return `https://challenger.ai/ref/${userId.substring(0, 8)}`;
        }
        
        if (profile && profile.username) {
            return `https://challenger.ai/ref/${profile.username}`;
        } else {
            return `https://challenger.ai/ref/${userId.substring(0, 8)}`;
        }
    } catch (error) {
        console.error('Error generating referral link:', error);
        return null;
    }
} 