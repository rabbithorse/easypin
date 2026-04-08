<template>
  <div class="auth-wrapper">
    <div class="auth-left">
      <div class="brand">
        <div class="logo-wrap">
          <span class="logo-icon">♿</span>
          <span class="logo-text">EasyPin</span>
        </div>
        <p class="tagline">招聘残障人才，共创包容职场</p>
      </div>
      <div class="benefits">
        <div class="benefit-item">
          <el-icon class="benefit-icon"><Trophy /></el-icon>
          <div>
            <div class="benefit-title">履行社会责任</div>
            <div class="benefit-desc">助力残障人士就业，提升企业 ESG 评分</div>
          </div>
        </div>
        <div class="benefit-item">
          <el-icon class="benefit-icon"><Money /></el-icon>
          <div>
            <div class="benefit-title">享受税收优惠</div>
            <div class="benefit-desc">安置残障员工可享受残保金减免及税收抵扣</div>
          </div>
        </div>
        <div class="benefit-item">
          <el-icon class="benefit-icon"><User /></el-icon>
          <div>
            <div class="benefit-title">精准人才匹配</div>
            <div class="benefit-desc">AI 智能匹配，快速找到合适的残障人才</div>
          </div>
        </div>
      </div>
    </div>
    <div class="auth-right">
      <div class="auth-card">
        <router-view />
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth-wrapper {
  display: flex;
  min-height: 100vh;
}
.auth-left {
  flex: 0 0 480px;
  background: linear-gradient(135deg, #1a6cf7 0%, #0d47a1 60%, #1565c0 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 60px 48px;
  color: #fff;
}
.brand { margin-bottom: 60px; }
.logo-wrap { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.logo-icon { font-size: 36px; }
.logo-text { font-size: 32px; font-weight: 700; letter-spacing: 1px; }
.tagline { font-size: 18px; color: rgba(255,255,255,0.85); line-height: 1.5; }
.benefits { display: flex; flex-direction: column; gap: 28px; }
.benefit-item { display: flex; align-items: flex-start; gap: 16px; }
.benefit-icon { font-size: 28px; color: #ffd700; flex-shrink: 0; margin-top: 2px; }
.benefit-title { font-size: 16px; font-weight: 600; margin-bottom: 4px; }
.benefit-desc { font-size: 13px; color: rgba(255,255,255,0.75); line-height: 1.5; }
.auth-right {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  padding: 40px 24px;
}
.auth-card {
  width: 100%;
  max-width: 440px;
  background: #fff;
  border-radius: 16px;
  padding: 40px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.08);
}
@media (max-width: 900px) {
  .auth-left { display: none; }
}
</style>
