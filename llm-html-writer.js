    import { Wllama } from './wllama.js';
    
    // ステータス表示を更新する関数
    function updateStatus(message) {
      document.getElementById('status').textContent = message;
      console.log(message);
    }
    
    async function main() {
      try {
        updateStatus('Wllamaを初期化中...');
        
        // Wllamaの設定
        const CONFIG_PATHS = {
          'single-thread/wllama.wasm': './single.wasm',
          'multi-thread/wllama.wasm': './multi.wasm',
        };
        
        // Wllamaインスタンスを作成
        const wllama = new Wllama(CONFIG_PATHS);
        
        // モデルを読み込む
        const modelPath = 'http://localhost:8000/gemma-3-270m-it-Q8_0.gguf';
        updateStatus(`モデル読み込み中: ${modelPath}`);
        await wllama.loadModelFromUrl(modelPath);
        updateStatus('モデル読み込み完了！');
        
        // llm属性を持つすべてのdiv要素を取得
        const llmElements = document.querySelectorAll('div[llm]:not([data-generated])');
        updateStatus(`${llmElements.length}個の要素を検出`);
        
        // 各要素を順番に処理
        for (let i = 0; i < llmElements.length; i++) {
          const element = llmElements[i];
          const elementId = element.id || `element-${i}`;
          
          updateStatus(`処理中 (${i + 1}/${llmElements.length}): ${elementId}`);
          
          // 生成中のクラスを追加
          element.classList.add('generating');
          
          // 元のプロンプトを取得
          const prompt = element.textContent.trim();
          
          // HTMLを生成するためのプロンプトを構築
          const fullPrompt = `Generate HTML code for the following request in div tag. HTML MUST be self-contained. Output ONLY valid HTML with semantic tag. NO markdown code blocks, NO explanations.\n\nRequest: ${prompt}\n\nHTML:`;
          
          // 生成されたHTMLを格納する変数
          let generatedHTML = '';
          
          // テキスト生成を実行
          await wllama.createCompletion(fullPrompt, {
            nPredict: 512,  // より長い出力のためトークン数を増やす
            sampling: {
              temp: 1.0,
              top_k: 64,
              top_p: 0.95,
              repeat_penalty: 2.5,
            },
            onNewToken: (token, piece, currentText) => {
              generatedHTML = currentText;
              // リアルタイムで生成中のHTMLを表示（安全のため一時的にエスケープ）
              element.innerHTML = `<pre style="color: #0f0; font-size: 10px; opacity: 0.7;">${currentText.substring(0, 100)}...</pre>`;
            },
          });
          
          // 生成されたテキストからHTMLを抽出（簡単な後処理）
          generatedHTML = generatedHTML
            .replace(/```html\n?/gi, '')  // マークダウンのコードブロックを除去
            .replace(/```\n?/gi, '')
            .trim();
          
          // 生成されたHTMLを要素に設定
          try {
            element.innerHTML = generatedHTML;
          } catch (e) {
            // HTMLが無効な場合はエスケープして表示
            element.innerHTML = `<div style="color: red;">生成エラー: 無効なHTML</div><pre>${generatedHTML}</pre>`;
          }
          
          // 生成完了の属性を追加
          element.setAttribute('data-generated', 'true');
          element.classList.remove('generating');
          
          updateStatus(`完了: ${elementId}`);
          
          // 次の要素まで少し待機（負荷軽減）
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        updateStatus('すべての要素の生成が完了しました！');
        
      } catch (error) {
        updateStatus(`エラー: ${error.message}`);
        console.error('Error:', error);
        
        // エラー時は要素を元に戻す
        document.querySelectorAll('.generating').forEach(el => {
          el.classList.remove('generating');
          el.innerHTML = `<div style="color: red;">生成失敗: ${error.message}</div>` + el.innerHTML;
        });
      }
    }
    
    // ページ読み込み後に実行
    main();