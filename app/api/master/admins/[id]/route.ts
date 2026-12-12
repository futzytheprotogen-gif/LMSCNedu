import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tanganiErrorRbac, wajibMasterAdmin } from "@/lib/rbac";

interface KonteksRute {
  params: Promise<{ id: string }>;
}

const ROLE_ADMIN_BIASA = ["ADMIN", "KEPSEK", "KURIKULUM"] as const;
type RoleAdminBiasa = (typeof ROLE_ADMIN_BIASA)[number];

export async function PATCH(request: NextRequest, { params }: KonteksRute) {
  try {
    const sesi = await wajibMasterAdmin(request);
    const { id } = await params;
    const body = await request.json().catch(() => null);

    const target = await db.admin.findUnique({
      where: { id },
      select: { id: true, email: true, role: true, aktif: true },
    });
    if (!target) {
      return NextResponse.json({ pesan: "Akun administrator tidak ditemukan." }, { status: 404 });
    }
    if (target.role === "MASTER_ADMIN") {
      return NextResponse.json(
        { pesan: "Akun Master Admin dilindungi dan tidak dapat diubah dari panel ini." },
        { status: 403 }
      );
    }

    if (typeof body?.aktif === "boolean") {
      if (target.aktif === body.aktif) {
        return NextResponse.json({ pesan: "Status akun sudah sesuai." }, { status: 400 });
      }

      const updated = await db.$transaction(async (tx) => {
        const perubahan = await tx.admin.updateMany({
          where: { id, role: { not: "MASTER_ADMIN" } },
          data: { aktif: body.aktif },
        });
        if (perubahan.count !== 1) return null;

        const account = await tx.admin.findUnique({
          where: { id },
          select: { id: true, email: true, nama: true, role: true, aktif: true, createdAt: true },
        });
        if (!account) return null;
        await tx.securityAuditLog.create({
          data: {
            actorId: sesi.userId,
            actorNama: sesi.nama,
            actorRole: sesi.role,
            action: body.aktif ? "ADMIN_ACCOUNT_UNBANNED" : "ADMIN_ACCOUNT_BANNED",
            details: `${target.email}: ${body.aktif ? "aktif" : "diblokir"}`,
          },
        });
        return account;
      });
      if (!updated) {
        return NextResponse.json(
          { pesan: "Akun tidak ditemukan atau tidak dapat diubah." },
          { status: 404 }
        );
      }
      return NextResponse.json({ data: updated });
    }

    const role = body?.role as RoleAdminBiasa;
    if (!ROLE_ADMIN_BIASA.includes(role)) {
      return NextResponse.json(
        { pesan: "Role hanya dapat diubah menjadi ADMIN, KEPSEK, atau KURIKULUM." },
        { status: 400 }
      );
    }

    const updated = await db.$transaction(async (tx) => {
      const perubahan = await tx.admin.updateMany({
        where: { id, role: { not: "MASTER_ADMIN" } },
        data: { role },
      });
      if (perubahan.count !== 1) return null;

      const account = await tx.admin.findUnique({
        where: { id },
        select: { id: true, email: true, nama: true, role: true, aktif: true, createdAt: true },
      });
      if (!account) return null;
      await tx.securityAuditLog.create({
        data: {
          actorId: sesi.userId,
          actorNama: sesi.nama,
          actorRole: sesi.role,
          action: "ADMIN_ROLE_CHANGED",
          details: `${target.email}: ${target.role} -> ${account.role}`,
        },
      });
      return account;
    });
    if (!updated) {
      return NextResponse.json(
        { pesan: "Akun tidak ditemukan atau tidak dapat diubah." },
        { status: 404 }
      );
    }
    return NextResponse.json({ data: updated });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Gagal mengubah role administrator." }, { status: 500 })
    );
  }
}

export async function DELETE(request: NextRequest, { params }: KonteksRute) {
  try {
    const sesi = await wajibMasterAdmin(request);
    const { id } = await params;
    const target = await db.admin.findUnique({
      where: { id },
      select: { id: true, email: true, role: true },
    });
    if (!target) {
      return NextResponse.json({ pesan: "Akun administrator tidak ditemukan." }, { status: 404 });
    }
    if (target.role === "MASTER_ADMIN") {
      return NextResponse.json(
        { pesan: "Akun Master Admin dilindungi dan tidak dapat dihapus dari panel ini." },
        { status: 403 }
      );
    }

    const deleted = await db.$transaction(async (tx) => {
      const penghapusan = await tx.admin.deleteMany({
        where: { id, role: { not: "MASTER_ADMIN" } },
      });
      if (penghapusan.count !== 1) return false;
      await tx.securityAuditLog.create({
        data: {
          actorId: sesi.userId,
          actorNama: sesi.nama,
          actorRole: sesi.role,
          action: "ADMIN_ACCOUNT_DELETED",
          details: `${target.role}: ${target.email}`,
        },
      });
      return true;
    });
    if (!deleted) {
      return NextResponse.json(
        { pesan: "Akun tidak ditemukan atau tidak dapat dihapus." },
        { status: 404 }
      );
    }

    return NextResponse.json({ pesan: "Akun administrator berhasil dihapus." });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Gagal menghapus akun administrator." }, { status: 500 })
    );
  }
}
