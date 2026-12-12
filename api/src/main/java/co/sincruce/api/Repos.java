package co.sincruce.api;

import org.springframework.data.jpa.repository.JpaRepository;

interface OpinionRepository extends JpaRepository<Opinion, Long> {}
interface ContactoRepository extends JpaRepository<Contacto, Long> {}
