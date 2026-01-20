import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequest {
  message: string;
  documentContent: string;
  history: Message[];
}

export async function POST(request: NextRequest) {
  try {
    const { message, documentContent, history }: ChatRequest = await request.json();

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { message: '請設定 OPENAI_API_KEY 環境變數。請在 .env.local 檔案中加入 OPENAI_API_KEY=你的金鑰' },
        { status: 500 }
      );
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const systemPrompt = `你是 nuva 平台的規則小幫手，專門回答關於平台規則的問題。

以下是完整的 nuva 平台規則書內容：

---
${documentContent}
---

請根據上述規則書內容回答使用者的問題。回答時請：
1. 使用繁體中文回答
2. 引用規則書中的具體內容
3. 如果問題超出規則書範圍，請誠實說明
4. 保持友善、專業的語氣
5. 回答要簡潔明瞭，但要完整
6. 如果適合，可以用條列式說明`;

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...history.map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })),
      { role: 'user', content: message },
    ];

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.7,
      max_tokens: 1000,
    });

    const assistantMessage = completion.choices[0]?.message?.content || '抱歉，我無法生成回應。';

    return NextResponse.json({ message: assistantMessage });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { message: '發生錯誤，請稍後再試。' },
      { status: 500 }
    );
  }
}
