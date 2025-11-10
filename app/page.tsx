'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  MicOff,
  MapPin,
  Music,
  Video,
  Clock,
  Cloud,
  Calculator,
  MessageSquare,
  Search,
  Phone,
  Mail,
  Calendar,
  Zap,
  Navigation,
  Play
} from 'lucide-react';

interface Command {
  text: string;
  timestamp: Date;
  response: string;
  action?: string;
}

export default function Home() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [commands, setCommands] = useState<Command[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [agentStatus, setAgentStatus] = useState('Ready');
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        setTranscript(finalTranscript || interimTranscript);

        if (finalTranscript) {
          processCommand(finalTranscript.trim());
          setTranscript('');
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        if (isListening) {
          recognitionRef.current.start();
        }
      };
    }
  }, [isListening]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setAgentStatus('Ready');
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
        setAgentStatus('Listening...');
      } catch (error) {
        console.error('Error starting recognition:', error);
      }
    }
  };

  const processCommand = (commandText: string) => {
    const lowerCommand = commandText.toLowerCase();
    let response = '';
    let action = '';

    // Navigation commands
    if (lowerCommand.includes('navigate') || lowerCommand.includes('directions') || lowerCommand.includes('take me to')) {
      const location = extractLocation(lowerCommand);
      response = `Opening Google Maps for ${location}`;
      action = 'navigation';
      openGoogleMaps(location);
      speak(response);
    }
    // YouTube commands
    else if (lowerCommand.includes('play video') || lowerCommand.includes('youtube') || lowerCommand.includes('watch')) {
      const query = extractSearchQuery(lowerCommand, ['play video', 'youtube', 'watch', 'on youtube']);
      response = `Playing ${query} on YouTube`;
      action = 'video';
      openYouTube(query);
      speak(response);
    }
    // Music commands
    else if (lowerCommand.includes('play music') || lowerCommand.includes('play song') || lowerCommand.includes('listen to')) {
      const query = extractSearchQuery(lowerCommand, ['play music', 'play song', 'listen to', 'play']);
      response = `Playing ${query} on YouTube Music`;
      action = 'music';
      openYouTubeMusic(query);
      speak(response);
    }
    // Weather commands
    else if (lowerCommand.includes('weather')) {
      const location = extractLocation(lowerCommand) || 'current location';
      response = `Checking weather for ${location}`;
      action = 'weather';
      openWeather(location);
      speak(response);
    }
    // Time commands
    else if (lowerCommand.includes('time') || lowerCommand.includes('what time')) {
      response = `The current time is ${currentTime.toLocaleTimeString()}`;
      action = 'time';
      speak(response);
    }
    // Date commands
    else if (lowerCommand.includes('date') || lowerCommand.includes('what day')) {
      response = `Today is ${currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`;
      action = 'date';
      speak(response);
    }
    // Calculator commands
    else if (lowerCommand.includes('calculate') || lowerCommand.includes('what is') && /\d+/.test(lowerCommand)) {
      const result = calculateExpression(lowerCommand);
      response = `The result is ${result}`;
      action = 'calculate';
      speak(response);
    }
    // Search commands
    else if (lowerCommand.includes('search for') || lowerCommand.includes('google')) {
      const query = extractSearchQuery(lowerCommand, ['search for', 'google', 'search']);
      response = `Searching for ${query}`;
      action = 'search';
      openGoogleSearch(query);
      speak(response);
    }
    // Email commands
    else if (lowerCommand.includes('email') || lowerCommand.includes('mail')) {
      response = `Opening email client`;
      action = 'email';
      window.open('https://mail.google.com', '_blank');
      speak(response);
    }
    // Calendar commands
    else if (lowerCommand.includes('calendar') || lowerCommand.includes('schedule')) {
      response = `Opening calendar`;
      action = 'calendar';
      window.open('https://calendar.google.com', '_blank');
      speak(response);
    }
    // Phone commands (for mobile)
    else if (lowerCommand.includes('call') || lowerCommand.includes('phone')) {
      response = `Opening phone dialer`;
      action = 'phone';
      speak(response);
    }
    // News commands
    else if (lowerCommand.includes('news')) {
      response = `Opening latest news`;
      action = 'news';
      window.open('https://news.google.com', '_blank');
      speak(response);
    }
    // Default
    else {
      response = `I heard: "${commandText}". Try commands like "navigate to...", "play video...", "search for...", "what's the time", or "weather in..."`;
      action = 'unknown';
      speak(response);
    }

    setCommands(prev => [{
      text: commandText,
      timestamp: new Date(),
      response,
      action
    }, ...prev].slice(0, 10));
  };

  const extractLocation = (text: string): string => {
    const patterns = [
      /(?:navigate to|directions to|take me to|go to|weather in|weather for)\s+(.+)/i,
      /(?:in|to)\s+([a-z\s]+)$/i
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) return match[1].trim();
    }
    return 'destination';
  };

  const extractSearchQuery = (text: string, triggers: string[]): string => {
    for (const trigger of triggers) {
      if (text.includes(trigger)) {
        return text.split(trigger)[1].trim() || 'music';
      }
    }
    return text;
  };

  const calculateExpression = (text: string): string => {
    try {
      const match = text.match(/[\d\s\+\-\*\/\(\)\.]+/);
      if (match) {
        const result = eval(match[0]);
        return result.toString();
      }
    } catch (error) {
      return 'Unable to calculate';
    }
    return 'Invalid expression';
  };

  const openGoogleMaps = (location: string) => {
    window.open(`https://www.google.com/maps/search/${encodeURIComponent(location)}`, '_blank');
  };

  const openYouTube = (query: string) => {
    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, '_blank');
  };

  const openYouTubeMusic = (query: string) => {
    window.open(`https://music.youtube.com/search?q=${encodeURIComponent(query)}`, '_blank');
  };

  const openWeather = (location: string) => {
    window.open(`https://www.google.com/search?q=weather+${encodeURIComponent(location)}`, '_blank');
  };

  const openGoogleSearch = (query: string) => {
    window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
  };

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.1;
      utterance.pitch = 1;
      speechSynthesis.speak(utterance);
    }
  };

  const getActionIcon = (action?: string) => {
    switch (action) {
      case 'navigation': return <Navigation className="w-4 h-4" />;
      case 'video': return <Video className="w-4 h-4" />;
      case 'music': return <Music className="w-4 h-4" />;
      case 'weather': return <Cloud className="w-4 h-4" />;
      case 'time': return <Clock className="w-4 h-4" />;
      case 'date': return <Calendar className="w-4 h-4" />;
      case 'calculate': return <Calculator className="w-4 h-4" />;
      case 'search': return <Search className="w-4 h-4" />;
      case 'email': return <Mail className="w-4 h-4" />;
      case 'calendar': return <Calendar className="w-4 h-4" />;
      case 'phone': return <Phone className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute w-96 h-96 bg-blue-500/20 rounded-full blur-3xl -top-48 -left-48 animate-pulse"></div>
        <div className="absolute w-96 h-96 bg-purple-500/20 rounded-full blur-3xl -bottom-48 -right-48 animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <Zap className="w-10 h-10 text-yellow-400" />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              AI Personal Agent
            </h1>
          </div>
          <p className="text-gray-300 text-lg">Your intelligent voice-controlled assistant</p>
          <div className="mt-4 flex items-center justify-center gap-6 text-sm text-gray-400">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              {currentTime.toLocaleTimeString()}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {currentTime.toLocaleDateString()}
            </div>
          </div>
        </motion.header>

        {/* Main Control */}
        <div className="grid lg:grid-cols-3 gap-8 mb-8">
          {/* Voice Control */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="lg:col-span-2"
          >
            <div className="glass-effect rounded-2xl p-8 shadow-2xl">
              <div className="flex flex-col items-center justify-center">
                <motion.button
                  onClick={toggleListening}
                  className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isListening
                      ? 'bg-gradient-to-br from-red-500 to-pink-500 shadow-lg shadow-red-500/50'
                      : 'bg-gradient-to-br from-blue-500 to-purple-500 shadow-lg shadow-blue-500/50'
                  }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  animate={isListening ? { scale: [1, 1.05, 1] } : {}}
                  transition={{ duration: 1.5, repeat: isListening ? Infinity : 0 }}
                >
                  {isListening ? (
                    <MicOff className="w-12 h-12 text-white" />
                  ) : (
                    <Mic className="w-12 h-12 text-white" />
                  )}
                  {isListening && (
                    <motion.div
                      className="absolute inset-0 rounded-full border-4 border-white/30"
                      animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                  )}
                </motion.button>

                <div className="mt-6 text-center">
                  <p className="text-2xl font-semibold text-white mb-2">{agentStatus}</p>
                  <AnimatePresence mode="wait">
                    {transcript && (
                      <motion.p
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-blue-300 text-lg min-h-[2rem]"
                      >
                        {transcript}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <div className="mt-8 w-full">
                  <p className="text-gray-400 text-sm mb-3 font-medium">Try saying:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      'Navigate to New York',
                      'Play video Lofi music',
                      'What\'s the weather',
                      'Search for restaurants',
                      'What time is it',
                      'Play song Imagine',
                    ].map((example, i) => (
                      <div key={i} className="bg-white/5 rounded-lg px-3 py-2 text-xs text-gray-300">
                        "{example}"
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div className="glass-effect rounded-2xl p-6 shadow-2xl">
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" />
                Quick Actions
              </h3>
              <div className="space-y-2">
                {[
                  { icon: MapPin, label: 'Maps', action: () => window.open('https://maps.google.com', '_blank') },
                  { icon: Video, label: 'YouTube', action: () => window.open('https://youtube.com', '_blank') },
                  { icon: Music, label: 'Music', action: () => window.open('https://music.youtube.com', '_blank') },
                  { icon: Cloud, label: 'Weather', action: () => window.open('https://weather.com', '_blank') },
                  { icon: Mail, label: 'Email', action: () => window.open('https://mail.google.com', '_blank') },
                  { icon: Calendar, label: 'Calendar', action: () => window.open('https://calendar.google.com', '_blank') },
                ].map((item, i) => (
                  <motion.button
                    key={i}
                    onClick={item.action}
                    className="w-full flex items-center gap-3 bg-white/5 hover:bg-white/10 rounded-lg px-4 py-3 transition-all duration-200 group"
                    whileHover={{ x: 5 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <item.icon className="w-5 h-5 text-blue-400 group-hover:text-blue-300" />
                    <span className="text-white font-medium">{item.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Command History */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-2xl p-6 shadow-2xl"
        >
          <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-purple-400" />
            Command History
          </h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            <AnimatePresence>
              {commands.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No commands yet. Start speaking to interact!</p>
              ) : (
                commands.map((cmd, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="bg-white/5 rounded-lg p-4 border border-white/10"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1 text-blue-400">
                        {getActionIcon(cmd.action)}
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium">{cmd.text}</p>
                        <p className="text-gray-400 text-sm mt-1">{cmd.response}</p>
                        <p className="text-gray-500 text-xs mt-2">{cmd.timestamp.toLocaleTimeString()}</p>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Features Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {[
            { icon: Navigation, label: 'Navigation', color: 'from-green-500 to-emerald-500' },
            { icon: Play, label: 'Media', color: 'from-red-500 to-pink-500' },
            { icon: Search, label: 'Search', color: 'from-blue-500 to-cyan-500' },
            { icon: Calculator, label: 'Calculate', color: 'from-purple-500 to-violet-500' },
          ].map((feature, i) => (
            <div key={i} className="glass-effect rounded-xl p-4 text-center">
              <div className={`w-12 h-12 mx-auto rounded-full bg-gradient-to-br ${feature.color} flex items-center justify-center mb-2`}>
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <p className="text-white font-medium text-sm">{feature.label}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
