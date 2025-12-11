// src/utils/textFormatter.js
/**
 * 文本格式化工具：将原始文本优化为结构化的Markdown格式
 */

/**
 * 主函数：优化知识内容文本
 * @param {string} originalText - 原始文本
 * @param {string} title - 知识点标题
 * @returns {string} - 优化后的Markdown格式文本
 */
export function optimizeKnowledgeContent(originalText, title = '知识点内容') {
  if (!originalText || typeof originalText !== 'string') {
    return '';
  }

  let result = `# ${title}\n\n`;
  
  // 检测文本类型并应用相应处理
  if (isQuestionAnswerFormat(originalText)) {
    // Q&A 格式文本
    result += formatQuestionAnswerText(originalText);
  } else if (isNumberedFormat(originalText)) {
    // 数字编号格式文本
    result += formatNumberedText(originalText);
  } else {
    // 普通文本
    result += formatGeneralText(originalText);
  }
  
  // 最终清理
  result = cleanUpText(result);
  
  return result;
}

/**
 * 判断是否为 Q&A 格式
 */
function isQuestionAnswerFormat(text) {
  return /Q\d+\..*?(?=Q\d+\.|$)/s.test(text);
}

/**
 * 判断是否为数字编号格式
 */
function isNumberedFormat(text) {
  return /\d+\.\d+\s+.*/.test(text);
}

/**
 * 格式化 Q&A 文本
 */
function formatQuestionAnswerText(text) {
  let formatted = text;
  
  // 处理每个 Q&A 部分
  formatted = formatted.replace(/Q(\d+)\.\s*(.*?)(?=Q\d+\.|$)/gs, (match, num, content) => {
    const lines = content.trim().split('\n');
    const title = lines[0].trim();
    let body = lines.slice(1).join('\n').trim();
    
    // 优化正文内容
    body = enhanceBodyContent(body);
    
    return `## ${num}. ${title}\n\n${body}\n\n`;
  });
  
  return formatted;
}

/**
 * 格式化数字编号文本
 */
function formatNumberedText(text) {
  let formatted = text;
  
  // 处理主编号 1., 2., 3. 等
  formatted = formatted.replace(/^(\d+)\.\s+(.*?)(?=\n\d+\.|\n{2,}|$)/gms, (match, num, content) => {
    return `## ${num}. ${content.trim()}\n\n`;
  });
  
  // 处理子编号 1.1, 1.2 等
  formatted = formatted.replace(/^(\d+\.\d+)\s+(.*)$/gm, '### $1 $2');
  
  // 处理三级编号 1.1.1 等
  formatted = formatted.replace(/^(\d+\.\d+\.\d+)\s+(.*)$/gm, '#### $1 $2');
  
  return formatted;
}

/**
 * 格式化普通文本
 */
function formatGeneralText(text) {
  let formatted = text;
  
  // 分割段落
  const paragraphs = formatted.split(/\n\s*\n/);
  
  formatted = paragraphs.map(para => {
    let enhancedPara = para;
    
    // 加粗定义型内容
    enhancedPara = enhancedPara.replace(/^(定义|概念|特点|特征|步骤|过程|方法|原理|公式|定理|推论)：/gmi, '**$1：**');
    
    // 处理冒号后的列表
    enhancedPara = enhancedPara.replace(/([^：\n]+)：\s*([^：\n]+)/g, (match, label, value) => {
      const items = value.trim().split(/\s+/).filter(item => item && item.length > 1);
      
      if (items.length > 1) {
        return `**${label}**：\n${items.map(item => `- ${item}`).join('\n')}`;
      }
      
      return `**${label}**：${value}`;
    });
    
    // 处理连续的短句转为列表
    const lines = enhancedPara.split('\n');
    if (lines.length >= 3 && lines.every(line => line.length < 80 && !line.includes('：'))) {
      enhancedPara = lines
        .map(line => line.trim())
        .filter(line => line)
        .map(line => `- ${line}`)
        .join('\n');
    }
    
    return enhancedPara;
  }).join('\n\n');
  
  return formatted;
}

/**
 * 优化正文内容
 */
function enhanceBodyContent(body) {
  let enhanced = body;
  
  // 1. 处理定义部分
  enhanced = enhanced.replace(/^(定义|概念)：\s*(.*)$/gmi, '**$1：** $2\n');
  
  // 2. 处理过程/步骤部分
  enhanced = enhanced.replace(/^(过程|步骤)：/gmi, '**$1：**\n');
  
  // 3. 处理特征/特点部分
  enhanced = enhanced.replace(/^(特征|特点|特性)：\s*(.*)$/gmi, (match, label, items) => {
    const itemList = items.split(/\s+/).filter(item => item && item.length > 1);
    if (itemList.length > 1) {
      return `**${label}：**\n${itemList.map(item => `- ${item}`).join('\n')}`;
    }
    return `**${label}：** ${items}`;
  });
  
  // 4. 将换行分隔的短句转为列表
  const lines = enhanced.split('\n');
  if (lines.length > 2 && lines.every(line => line.trim().length > 0 && line.trim().length < 60)) {
    enhanced = lines
      .map(line => line.trim())
      .filter(line => line)
      .map(line => {
        // 跳过已经是列表项的行
        if (line.startsWith('-') || line.startsWith('*') || /^\d+\./.test(line)) {
          return line;
        }
        return `- ${line}`;
      })
      .join('\n');
  }
  
  // 5. 保护数学公式
  enhanced = preserveMathFormulas(enhanced); // 修改这里：使用 preserve 代替 protected
  
  return enhanced;
}

/**
 * 保护数学公式不被格式化破坏
 */
function preserveMathFormulas(text) { // 修改这里：函数名改为 preserveMathFormulas
  let processedText = text; // 修改这里：变量名改为 processedText
  const mathBlocks = [];
  
  // 保护块级公式 $$
  processedText = processedText.replace(/\$\$[\s\S]*?\$\$/g, (match) => {
    mathBlocks.push(match);
    return `__MATH_BLOCK_${mathBlocks.length - 1}__`;
  });
  
  // 保护行内公式 $
  processedText = processedText.replace(/\$[^$\n]+\$/g, (match) => {
    mathBlocks.push(match);
    return `__MATH_INLINE_${mathBlocks.length - 1}__`;
  });
  
  // 进行其他格式化...
  
  // 恢复数学公式
  processedText = processedText.replace(/__MATH_(BLOCK|INLINE)_(\d+)__/g, (match, type, index) => {
    return mathBlocks[parseInt(index)];
  });
  
  return processedText;
}

/**
 * 文本清理和优化
 */
function cleanUpText(text) {
  let cleaned = text;
  
  // 移除多余的空行
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
  
  // 移除行首行尾空白
  cleaned = cleaned.split('\n').map(line => line.trim()).join('\n');
  
  // 确保标题后有换行
  cleaned = cleaned.replace(/(#{1,6}.*?)$/gm, '$1\n');
  
  return cleaned.trim();
}

/**
 * 快速格式化函数（简单版本）
 */
export function quickFormat(text) {
  if (!text) return '';
  
  let formatted = text;
  
  // 基础处理
  formatted = formatted
    .replace(/Q(\d+)\./g, '## $1.')  // Q1. -> ## 1.
    .replace(/^(\d+)\. /gm, '## $1. ')  // 1. -> ## 1.
    .replace(/^(\d+\.\d+) /gm, '### $1 ')  // 1.1 -> ### 1.1
    .replace(/^(定义|特点|步骤|过程|公式|定理)：/gmi, '**$1：**')
    .replace(/\n\s*\n/g, '\n\n');  // 标准化换行
  
  return formatted;
}

/**
 * 将文本转换为更适合阅读的格式
 */
export function formatForReading(text) {
  const formatted = optimizeKnowledgeContent(text);
  
  // 添加一些美化
  return formatted
    .replace(/^#{1,6} (.*)$/gm, (match, title) => {
      const level = match.match(/^#+/)[0].length;
      const emojis = ['📘', '📚', '📖', '🔍', '💡', '⚡'];
      const emoji = emojis[Math.min(level - 1, emojis.length - 1)] || '📝';
      return `${'#'.repeat(level)} ${emoji} ${title}`;
    });
}

// 导出所有函数
export default {
  optimizeKnowledgeContent,
  quickFormat,
  formatForReading
};

// 注意：这里不应该有 export * from './textFormatter'，因为这是同一个文件
// 移除这一行