
"use strict";

const WORDS = [
  {
    word: "apple",
    meaning: "りんご",
    explanation: "apple は「りんご」という意味です。",
    example: "I eat an apple.",
    exampleMeaning: "私はりんごを食べます。"
  },
  {
    word: "book",
    meaning: "本",
    explanation: "book は「本」という意味です。",
    example: "This is my book.",
    exampleMeaning: "これは私の本です。"
  },
  {
    word: "school",
    meaning: "学校",
    explanation: "school は「学校」という意味です。",
    example: "I go to school.",
    exampleMeaning: "私は学校に行きます。"
  },
  {
    word: "friend",
    meaning: "友達",
    explanation: "friend は「友達」という意味です。",
    example: "He is my friend.",
    exampleMeaning: "彼は私の友達です。"
  },
  {
    word: "water",
    meaning: "水",
    explanation: "water は「水」という意味です。",
    example: "I drink water.",
    exampleMeaning: "私は水を飲みます。"
  },
  {
    word: "beautiful",
    meaning: "美しい",
    explanation: "beautiful は「美しい」という意味です。",
    example: "This flower is beautiful.",
    exampleMeaning: "この花は美しいです。"
  },
  {
    word: "important",
    meaning: "重要な",
    explanation: "important は「重要な」という意味です。",
    example: "English is important.",
    exampleMeaning: "英語は重要です。"
  },
  {
    word: "family",
    meaning: "家族",
    explanation: "family は「家族」という意味です。",
    example: "I love my family.",
    exampleMeaning: "私は家族が大好きです。"
  },
  {
    word: "music",
    meaning: "音楽",
    explanation: "music は「音楽」という意味です。",
    example: "I like music.",
    exampleMeaning: "私は音楽が好きです。"
  },
  {
    word: "morning",
    meaning: "朝",
    explanation: "morning は「朝」という意味です。",
    example: "Good morning!",
    exampleMeaning: "おはようございます！"
  },
  {
    word: "animal",
    meaning: "動物",
    explanation: "animal は「動物」という意味です。",
    example: "I like this animal.",
    exampleMeaning: "私はこの動物が好きです。"
  },
  {
    word: "answer",
    meaning: "答え",
    explanation: "answer は「答え」という意味です。",
    example: "I know the answer.",
    exampleMeaning: "私は答えを知っています。"
  },
  {
    word: "question",
    meaning: "質問",
    explanation: "question は「質問」という意味です。",
    example: "I have a question.",
    exampleMeaning: "私は質問があります。"
  },
  {
    word: "picture",
    meaning: "写真",
    explanation: "picture は「写真・絵」という意味です。",
    example: "Look at this picture.",
    exampleMeaning: "この写真を見てください。"
  },
  {
    word: "country",
    meaning: "国",
    explanation: "country は「国」という意味です。",
    example: "Japan is a beautiful country.",
    exampleMeaning: "日本は美しい国です。"
  },
  {
    word: "travel",
    meaning: "旅行する",
    explanation: "travel は「旅行する」という意味です。",
    example: "I want to travel.",
    exampleMeaning: "私は旅行したいです。"
  },
  {
    word: "usually",
    meaning: "たいてい",
    explanation: "usually は「たいてい」という意味です。",
    example: "I usually walk to school.",
    exampleMeaning: "私はたいてい歩いて学校に行きます。"
  },
  {
    word: "sometimes",
    meaning: "ときどき",
    explanation: "sometimes は「ときどき」という意味です。",
    example: "I sometimes play soccer.",
    exampleMeaning: "私はときどきサッカーをします。"
  },
  {
    word: "always",
    meaning: "いつも",
    explanation: "always は「いつも」という意味です。",
    example: "I always get up at seven.",
    exampleMeaning: "私はいつも7時に起きます。"
  },
  {
    word: "difficult",
    meaning: "難しい",
    explanation: "difficult は「難しい」という意味です。",
    example: "This question is difficult.",
    exampleMeaning: "この質問は難しいです。"
  }
];
