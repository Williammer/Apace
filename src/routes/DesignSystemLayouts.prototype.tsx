import type { ReactNode } from 'react'

type LayoutProps = {
  masthead: ReactNode
  navigation: ReactNode
  context: ReactNode
  content: ReactNode
  tools: ReactNode
  footer: ReactNode
}

export function VariantA(p: LayoutProps) {
  return (
    <div className="prototype-air">
      {p.masthead}
      <div className="prototype-air-body">
        <aside className="prototype-air-sidebar">
          {p.navigation}
          {p.context}
          <div className="prototype-sidebar-foot">
            只在此刻，专注一页。<span>书籍留在本机，阅读属于自己。</span>
          </div>
        </aside>
        <main id="prototype-content" className="prototype-air-main">
          {p.tools}
          {p.content}
          {p.footer}
        </main>
      </div>
    </div>
  )
}

export function VariantB(p: LayoutProps) {
  return (
    <div className="prototype-folio">
      {p.masthead}
      <div className="prototype-folio-nav">
        {p.navigation}
        <span>给阅读留一段完整的时间</span>
      </div>
      <main id="prototype-content" className="prototype-spread">
        <aside className="prototype-verso">
          <span className="prototype-bookplate">Apace 私人藏书</span>
          {p.context}
          <div className="prototype-folio-imprint">
            <span>读得进去，比读得更快重要。</span>
          </div>
        </aside>
        <div className="prototype-recto">
          {p.tools}
          {p.content}
          {p.footer}
        </div>
      </main>
    </div>
  )
}

export function VariantC(p: LayoutProps) {
  return (
    <div className="prototype-focus">
      {p.masthead}
      <div className="prototype-focus-nav">
        {p.navigation}
        <span>
          <i /> 本地阅读空间
        </span>
      </div>
      <main id="prototype-content" className="prototype-console">
        <div className="prototype-console-main">
          {p.content}
          {p.footer}
        </div>
        <aside className="prototype-console-side">
          {p.tools}
          {p.context}
        </aside>
      </main>
    </div>
  )
}
