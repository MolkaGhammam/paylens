import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import './ui.css'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'quiet' }
export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`ui-button ui-button--${variant} ${className}`} {...props} />
}
export function Card({ className = '', ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={`ui-card ${className}`} {...props} />
}
export function Badge({ className = '', ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={`ui-badge ${className}`} {...props} />
}
type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }
export function Input({ label, id, className = '', ...props }: InputProps) {
  return <div className={`ui-field ${className}`}><label htmlFor={id}>{label}</label><input id={id} {...props} /></div>
}
export function Avatar({ name, className = '' }: { name: string; className?: string }) {
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'P'
  return <span className={`avatar ${className}`} aria-label={name || 'Account'}>{initials}</span>
}
export function StatTile({ label, value }: { label: string; value: ReactNode }) {
  return <div className="ui-stat"><span>{label}</span><strong>{value}</strong></div>
}
export function EmptyState({ title, description }: { title: string; description: string }) {
  return <section className="ui-empty"><h2>{title}</h2><p>{description}</p></section>
}
export function Skeleton({ label }: { label: string }) {
  return <div className="ui-skeleton" role="status" aria-label={label} />
}
export function Logo({ markOnly = false }: { markOnly?: boolean }) {
  return <span className="ui-logo"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 36 36" width="28" height="28" fill="none"><circle cx="15" cy="15" r="9" stroke="currentColor" strokeWidth="2" /><path d="M21.5 21.5 27 27M10 18v-3m4 3v-6m4 6V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></span>{!markOnly && <span>PayLens</span>}</span>
}
