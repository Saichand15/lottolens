import { Link } from 'react-router-dom'
import './TrueFriendsHub.css'

const HUB_ITEMS = [
  {
    title: 'LottoLens True Friends',
    icon: '🎱',
    desc: 'Main Lotto True Friends + Puzzle view.',
    to: '/lotto/hotgrid?tab=truefriends&share=1',
    tags: ['5/45', 'True Friends', 'Puzzle'],
    tone: 'lotto',
  },
  {
    title: 'PowerLens True Friends',
    icon: '🔴',
    desc: 'Powerball True Friends + Puzzle view.',
    to: '/powerball/hotgrid?tab=truefriends&share=1',
    tags: ['5/69', 'True Friends', 'Puzzle'],
    tone: 'pb',
  },
  {
    title: 'MegaLens True Friends',
    icon: '🟡',
    desc: 'Mega Millions True Friends + Puzzle view.',
    to: '/megamillions/hotgrid?tab=truefriends&share=1',
    tags: ['5/70', 'True Friends', 'Puzzle'],
    tone: 'mm',
  },
  {
    title: 'PickLens True Friends',
    icon: '🟣',
    desc: 'Pick 3 digits True Friends + Puzzle view.',
    to: '/pick3/hotgrid?tab=truefriends&share=1',
    tags: ['Pick 3', 'Digits', 'Puzzle'],
    tone: 'p3',
  },
  {
    title: 'PickLens Fireball True Friends',
    icon: '💜',
    desc: 'Pick 3 Fireball-only True Friends + Puzzle view.',
    to: '/pick3/fire-hotgrid?tab=truefriends&share=1',
    tags: ['Fireball', 'True Friends', 'Puzzle'],
    tone: 'p3',
  },
]

export default function TrueFriendsHub() {
  return (
    <div className="tfh-page">
      <div className="tfh-hero">
        <h1 className="tfh-title">True Friends Puzzle Hub</h1>
        <p className="tfh-sub">Pick any flow below to jump directly into its True Friends + Puzzle view.</p>
      </div>

      <div className="tfh-grid">
        {HUB_ITEMS.map(item => (
          <Link key={item.title} to={item.to} className={`tfh-card tfh-card-${item.tone}`}>
            <div className="tfh-icon">{item.icon}</div>
            <div className="tfh-body">
              <h2 className="tfh-card-title">{item.title}</h2>
              <p className="tfh-card-desc">{item.desc}</p>
              <div className="tfh-tags">
                {item.tags.map(tag => <span key={tag} className="tfh-tag">{tag}</span>)}
              </div>
            </div>
            <span className="tfh-arrow">→</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
